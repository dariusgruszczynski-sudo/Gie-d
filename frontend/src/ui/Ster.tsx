import { useEffect, useRef, useState } from "react";
import { api, DryRunResponse, StatusResponse } from "../api/client";
import { money0 } from "./kit";
import { usePushNotifications } from "../hooks/usePushNotifications";

/* STER — szuflada sterowania dostępna z każdego ekranu (zasada KONTROLA).
   Trzyma tylko sterowanie: kto rządzi, pauza/wznów, „przemyśl teraz", awaryjny
   STOP, ręczna transakcja, symulacja (dry-run) i podgląd limitów ryzyka. */

type Venue = "alpaca" | "extended" | "crypto";

function useAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  async function run(key: string, fn: () => Promise<unknown>, okMsg: string) {
    setBusy(key); setMsg(null);
    try { await fn(); setMsg({ t: okMsg, ok: true }); } catch (e) { setMsg({ t: String(e), ok: false }); } finally { setBusy(null); }
  }
  return { busy, msg, run };
}

function EngineSection({ status, onChanged }: { status: StatusResponse; onChanged: () => void }) {
  const a = useAction();
  const venue: Venue = status.crypto_enabled ? "crypto" : "alpaca";
  const paused = status.crypto_enabled ? !!status.crypto_paused : status.is_paused;
  const halted = !!status.is_halted;
  return (
    <div className="cr-sec">
      <h4>Silnik {status.crypto_enabled ? `· KRYPTO 24/7 (${status.mode === "live" ? "🔴 LIVE" : "paper"})` : "· Akcje US"}</h4>
      {halted && <p className="hint" style={{ color: "var(--cr-down)" }}>⛔ Zatrzymany bezpiecznikiem: {status.halted_reason || ""}. „Odblokuj" wznawia i zeruje punkty odniesienia.</p>}
      <div className="cr-btnrow">
        {paused || halted ? (
          <button className="cr-btn primary" disabled={a.busy === "r"} onClick={() => a.run("r", () => api.resume(venue).then(onChanged), halted ? "Odblokowano" : "Wznowiono")}>▶ {halted ? "Odblokuj" : "Wznów"}</button>
        ) : (
          <button className="cr-btn warn" disabled={a.busy === "p"} onClick={() => a.run("p", () => api.pause(venue).then(onChanged), "Zatrzymano")}>❚❚ Pauza</button>
        )}
        <button className="cr-btn" disabled={a.busy === "c"} onClick={() => a.run("c", () => api.runCycleNow(venue).then(onChanged), "Cykl uruchomiony")}>↻ Przemyśl teraz</button>
        <button className="cr-btn" disabled={a.busy === "f"} onClick={() => a.run("f", () => api.refreshPortfolio(venue).then(onChanged), "Odświeżono wycenę")}>⟳ Odśwież wycenę</button>
      </div>
      {status.crypto_enabled && (
        <div className="cr-livetoggle">
          {status.mode === "live" ? (
            <button className="cr-btn" disabled={a.busy === "live"} onClick={() => a.run("live", async () => { const r = await api.setCryptoLive(false); window.alert(r.message); onChanged(); }, "Przełączono na PAPER")}>
              ⏸ Przełącz na PAPER (dry-run)
            </button>
          ) : (
            <button className="cr-btn live-arm" disabled={a.busy === "live"} onClick={() => { if (window.confirm("🔴 WŁĄCZYĆ HANDEL NA ŻYWO?\n\nOd następnego cyklu bot składa REALNE zlecenia na żywej gotówce (€120), gdy setup przejdzie bramki. Kontynuować?")) a.run("live", async () => { const r = await api.setCryptoLive(true); window.alert(r.message); onChanged(); }, "Włączono LIVE"); }}>
              🔴 Włącz HANDEL NA ŻYWO
            </button>
          )}
          <span className="cr-livenote">{status.mode === "live" ? "🔴 Realne zlecenia aktywne" : "Dry-run — zero realnych zleceń"}</span>
        </div>
      )}
      {a.msg && <div className={`cr-msg ${a.msg.ok ? "ok" : "err"}`}>{a.msg.t}</div>}
    </div>
  );
}

function PanicSection({ onChanged }: { onChanged: () => void }) {
  const a = useAction();
  async function panic() {
    if (!window.confirm("🛑 STOP WSZYSTKO?\n\nWstrzyma bota i SPRZEDA wszystkie pozycje po cenie rynkowej. Nieodwracalne. Kontynuować?")) return;
    await a.run("panic", async () => { const r = await api.panic(); window.alert(r.message || "Zrobione."); onChanged(); }, "Wstrzymano i sprzedano.");
  }
  async function resetHistory() {
    if (!window.confirm(
      "♻️ RESET DO CZYSTA?\n\nWyczyści historię aplikacji (log, wykres, liczniki), ZDEJMIE halt i zostawi silniki w STOP. " +
      "Nauczone lekcje ZOSTAJĄ. NIE rusza konta Kraken — czyści tylko lustro aplikacji. Kontynuować?"
    )) return;
    await a.run("reset", async () => { const r = await api.resetHistory(false); window.alert(r.message || "Wyczyszczono."); onChanged(); }, "Historia wyczyszczona.");
  }
  return (
    <div className="cr-sec">
      <h4>🛑 Awaryjny STOP</h4>
      <p className="hint">Wstrzymuje bota i zamyka wszystkie pozycje. Na wypadek paniki.</p>
      <button className="cr-panicbtn" disabled={a.busy === "panic"} onClick={panic}>{a.busy === "panic" ? "Zamykam wszystko…" : "🛑 Sprzedaj wszystko i wstrzymaj"}</button>
      <p className="hint" style={{ marginTop: 14 }}>Reset do czysta: czyści log/wykres/liczniki i zdejmuje halt (lekcje zostają). Nie rusza konta Kraken.</p>
      <button className="cr-btn warn block" disabled={a.busy === "reset"} onClick={resetHistory}>{a.busy === "reset" ? "Czyszczę…" : "♻️ Reset do czysta"}</button>
      {a.msg && <div className={`cr-msg ${a.msg.ok ? "ok" : "err"}`}>{a.msg.t}</div>}
    </div>
  );
}

function ConnectKrakenSection({ onChanged }: { onChanged: () => void }) {
  const a = useAction();
  const [key, setKey] = useState("");
  const [secret, setSecret] = useState("");
  async function connect() {
    if (!key.trim() || !secret.trim()) return;
    await a.run("connk", async () => {
      const r = await api.connectKraken(key.trim(), secret.trim());
      window.alert(r.message || "Podłączono.");
      setKey(""); setSecret("");  // nie trzymaj sekretu w polu po sukcesie
      onChanged();
    }, "Kraken podłączony.");
  }
  return (
    <div className="cr-sec">
      <h4>🐙 Podłącz Kraken (krypto)</h4>
      <p className="hint">Wklej klucze z Krakena (uprawnienia: odczyt konta + handel). Zapiszą się na serwerze i podłączą nogę krypto na Kraken (EUR) — bez restartu i bez wchodzenia na serwer. Sekret nie jest nigdzie pokazywany ani logowany.</p>
      <div className="cr-field"><label>API Key</label>
        <input type="text" autoComplete="off" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} placeholder="np. jFOK..." />
      </div>
      <div className="cr-field"><label>Private Key</label>
        <input type="password" autoComplete="off" spellCheck={false} value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="••••••••" />
      </div>
      <button className="cr-btn primary block" disabled={a.busy === "connk" || !key.trim() || !secret.trim()} onClick={connect}>
        {a.busy === "connk" ? "Łączę i sprawdzam…" : "🐙 Podłącz Kraken"}
      </button>
      {a.msg && <div className={`cr-msg ${a.msg.ok ? "ok" : "err"}`}>{a.msg.t}</div>}
    </div>
  );
}

function ManualSection({ status, onChanged }: { status: StatusResponse; onChanged: () => void }) {
  const a = useAction();
  const crypto = !!status.crypto_enabled;
  const list = crypto ? (status.crypto_universe ?? []) : status.whitelist;
  const venue: Venue = crypto ? "crypto" : "alpaca";
  const [symbol, setSymbol] = useState(list[0] ?? "");
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [usd, setUsd] = useState("50");
  const paper = status.mode !== "live";
  return (
    <div className="cr-sec">
      <h4>Ręczna transakcja{crypto ? " · krypto" : ""}</h4>
      <p className="hint">Przejmij ster na jedną transakcję. {paper ? "Konto papierowe." : "REALNE środki."}</p>
      <div className="cr-field"><label>Instrument</label>
        <select value={symbol} onChange={(e) => setSymbol(e.target.value)}>{list.map((s) => <option key={s} value={s}>{s}</option>)}</select>
      </div>
      <div className="cr-field"><label>Strona</label>
        <select value={side} onChange={(e) => setSide(e.target.value as "BUY" | "SELL")}><option value="BUY">KUP</option><option value="SELL">SPRZEDAJ</option></select>
      </div>
      <div className="cr-field"><label>Kwota USD</label><input type="number" min="1" value={usd} onChange={(e) => setUsd(e.target.value)} /></div>
      <button className="cr-btn primary block" disabled={a.busy === "mt" || !symbol}
        onClick={() => { if (window.confirm(`${side} ${symbol} za $${usd}? ${paper ? "Konto papierowe." : "REALNE zlecenie."}`)) a.run("mt", () => api.manualTrade({ symbol, side, usdt_amount: Number(usd), venue }).then(onChanged), "Zlecenie złożone"); }}>
        Złóż zlecenie
      </button>
      {a.msg && <div className={`cr-msg ${a.msg.ok ? "ok" : "err"}`}>{a.msg.t}</div>}
    </div>
  );
}

function DepositSection({ onChanged }: { onChanged: () => void }) {
  const a = useAction();
  const [amount, setAmount] = useState("100");
  return (
    <div className="cr-sec">
      <h4>Wpłata / wypłata konta</h4>
      <p className="hint">Zarejestruj dopłatę lub wypłatę środków. Wpłata NIE liczy się jako zysk bota i podnosi szczyt konta → dynamiczna podłoga bezpiecznika rośnie. Kwota ujemna = wypłata.</p>
      <div className="cr-field"><label>Kwota EUR</label><input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
      <button className="cr-btn primary block" disabled={a.busy === "dep" || !Number(amount)}
        onClick={() => { const amt = Number(amount); if (window.confirm(`Zarejestrować ${amt >= 0 ? "wpłatę" : "wypłatę"} €${Math.abs(amt)}? To przesuwa szczyt i punkty odniesienia konta.`)) a.run("dep", () => api.recordDeposit(amt).then(onChanged), "Zarejestrowano"); }}>
        Zarejestruj
      </button>
      {a.msg && <div className={`cr-msg ${a.msg.ok ? "ok" : "err"}`}>{a.msg.t}</div>}
    </div>
  );
}

function DrySection({ status }: { status: StatusResponse }) {
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<DryRunResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const venue: Venue = status.crypto_enabled ? "crypto" : "alpaca";
  async function run() {
    setBusy(true); setErr(null); setRes(null);
    try { setRes(await api.dryRun(venue)); } catch (e) { setErr(String(e)); } finally { setBusy(false); }
  }
  const acts = (res?.proposals ?? []).filter((p) => p.action !== "HOLD");
  return (
    <div className="cr-sec">
      <h4>🧪 Symulacja (nic nie zleca)</h4>
      <p className="hint">Pokaż, co bot BY zrobił na żywych danych — bez składania zleceń.</p>
      <button className="cr-btn block" disabled={busy} onClick={run}>{busy ? "Analizuję…" : "▶ Odpal symulację"}</button>
      {err && <div className="cr-msg err">{err}</div>}
      {res && (
        <div style={{ marginTop: 8 }}>
          {res.regime && <p className="hint" style={{ margin: "0 0 4px" }}>Reżim: <b>{res.regime}</b></p>}
          {acts.length === 0 ? <p className="cr-prop-mut">Bot by nie handlował — wszystko na HOLD (czeka).</p>
            : acts.map((p, i) => (
              <div className="cr-prop" key={i}>
                <div className="cr-prop-top"><b>{p.symbol ?? "—"}</b><span className={`cr-prop-act ${p.action === "BUY" ? "buy" : "sell"}`}>{p.action}</span><span className="cr-prop-mut">pewność {Math.round(p.confidence * 100)}% · ~{p.effective_size_pct.toFixed(1)}%</span></div>
                <div className="cr-prop-why">{p.reasoning}</div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

function LimitsSection({ status }: { status: StatusResponse }) {
  return (
    <div className="cr-sec">
      <h4>Limity ryzyka (bezpieczniki)</h4>
      <p className="hint">Po przekroczeniu bot sam się wstrzyma. Zmiana knobów strategii = w configu, świadomie.</p>
      <div className="cr-limits">
        <div className="cr-limit"><div className="k">Dzień</div><div className="v" style={{ color: "var(--cr-down)" }}>−{status.daily_loss_limit_pct}%</div></div>
        <div className="cr-limit"><div className="k">Tydzień</div><div className="v" style={{ color: "var(--cr-down)" }}>−{status.weekly_loss_limit_pct}%</div></div>
        <div className="cr-limit"><div className="k">Obsunięcie</div><div className="v" style={{ color: "var(--cr-down)" }}>−{status.max_drawdown_halt_pct}%</div></div>
      </div>
      <div className="cr-limits" style={{ marginTop: 8 }}>
        <div className="cr-limit"><div className="k">Maks. pozycja</div><div className="v">{status.max_position_pct}%</div></div>
        <div className="cr-limit"><div className="k">Szczyt konta</div><div className="v">{status.peak_account_value ? `$${Math.round(status.peak_account_value).toLocaleString("pl-PL")}` : "—"}</div></div>
        <div className="cr-limit"><div className="k">Skan</div><div className="v">~{status.poll_interval_minutes}m</div></div>
      </div>
    </div>
  );
}

// R24/R25: narzędzie re-sync — dociąga naszą bazę do realnych pozycji brokera.
// Pokazuje się TYLKO gdy księgi rozjechane (reconciliation.reconciled === false),
// bo wtedy watchdog haltuje silnik. Podgląd -> wykonanie (audytowane, idempotentne).
function ReconcileSection({ status, onChanged }: { status: StatusResponse; onChanged: () => void }) {
  const rec = status.reconciliation;
  const [busy, setBusy] = useState<string | null>(null);
  const [res, setRes] = useState<import("../api/client").ResyncReport | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (!rec || rec.reconciled) return null;
  const usd = (x: number) => money0(x); // UX#4: waluta zależna od venue (€ na Krakenie), nie twardy $
  async function preview() {
    setBusy("prev"); setErr(null);
    try { setRes(await api.reconcileResync(false)); } catch (e) { setErr(String(e)); } finally { setBusy(null); }
  }
  async function apply() {
    if (!window.confirm(`Uzgodnić księgi z brokerem?\n\nZaksięguje ${res?.count ?? "?"} pozycji jako realized stratę ${res ? usd(res.total_loss_usd) : ""}. Prostuje nasz rachunek wyniku (SALDO KONTA z brokera się NIE zmienia) i odblokowuje czyste wznowienie silnika. Operacja audytowana, idempotentna.`)) return;
    setBusy("apply"); setErr(null);
    try {
      const r = await api.reconcileResync(true);
      setRes(r);
      window.alert(`Uzgodniono ${r.count} pozycji. Spisano ${usd(r.total_loss_usd)} jako realized. Watchdog powinien teraz pokazać reconciled — silnik można wznowić.`);
      onChanged();
    } catch (e) { setErr(String(e)); } finally { setBusy(null); }
  }
  return (
    <div className="cr-sec">
      <h4>⚖️ Uzgodnij księgi z brokerem</h4>
      <p className="hint">Baza rozjechana z brokerem o <b>{usd(Math.abs(rec.residual_usd))}</b> (phantom). Uzgodnienie dociąga naszą bazę do brokera (źródło prawdy), prostuje realized i odblokowuje czyste wznowienie. Saldo konta (z brokera) się nie zmienia.</p>
      <button className="cr-btn block" disabled={busy !== null} onClick={preview}>{busy === "prev" ? "Liczę…" : "🔍 Podgląd uzgodnienia"}</button>
      {err && <div className="cr-msg err">{err}</div>}
      {res && (
        <div style={{ marginTop: 8 }}>
          <p className="hint" style={{ margin: "0 0 4px" }}>Do uzgodnienia: <b>{res.count}</b> poz. · spisanie realized: <b style={{ color: "var(--cr-down)" }}>{usd(res.total_loss_usd)}</b></p>
          {res.adjustments.slice(0, 8).map((aj) => (
            <p className="cr-prop-mut" key={aj.symbol} style={{ margin: "2px 0" }}>{aj.symbol}: {aj.excess_qty} szt. @ koszt {aj.avg_cost} → {usd(aj.loss_usd)}</p>
          ))}
          {!res.applied
            ? <button className="cr-btn warn block" disabled={busy !== null} onClick={apply} style={{ marginTop: 6 }}>{busy === "apply" ? "Uzgadniam…" : "✓ Wykonaj uzgodnienie"}</button>
            : <>
                <p className="cr-prop-mut" style={{ color: "var(--cr-up)" }}>✓ Uzgodnione — silnik można wznowić.</p>
                <button className="cr-btn block" disabled={busy !== null} onClick={async () => {
                  setBusy("epoch");
                  try { const r = await api.markEpoch(); window.alert(r.message || "Pomiar od teraz."); onChanged(); } catch (e) { setErr(String(e)); } finally { setBusy(null); }
                }}>{busy === "epoch" ? "Ustawiam…" : "🧭 Zacznij czysty pomiar od teraz (R27)"}</button>
              </>}
        </div>
      )}
    </div>
  );
}

function PushSection({ status, onChanged }: { status: StatusResponse; onChanged: () => void }) {
  const push = usePushNotifications();
  const a = useAction();
  const mode = status.push_mode ?? "off";
  const label: Record<string, string> = {
    unsupported: "Przeglądarka nie wspiera powiadomień",
    "server-off": "Serwer nie ma kluczy push (VAPID) — skontaktuj się z adminem",
    denied: "Zablokowane w ustawieniach telefonu — odblokuj powiadomienia dla tej strony",
    off: "Gotowe — włącz na tym telefonie",
    on: "Włączone na tym telefonie ✓",
  };
  const blocked = push.state === "unsupported" || push.state === "server-off" || push.state === "denied";
  return (
    <div className="cr-sec">
      <h4>🔔 Powiadomienia push</h4>
      <p className="hint">Dostaniesz sygnał na telefon przy każdym wejściu/wyjściu bota — przydatne, bo wejścia są rzadkie. <b>Na iPhonie:</b> najpierw DODAJ apkę do ekranu początkowego (Udostępnij → „Do ekranu początkowego") i otwórz ją stamtąd — inaczej iOS nie dopuści powiadomień (wymóg iOS 16.4+).</p>
      <p className="hint">Stan: <b>{label[push.state] ?? push.state}</b>{push.state === "on" && mode !== "off" ? ` · tryb: ${mode}` : ""}</p>
      {push.state === "on" ? (
        <div className="cr-btnrow">
          <button className="cr-btn" disabled={push.busy} onClick={() => push.test()}>✉ Wyślij testowy</button>
          <button className="cr-btn warn" disabled={push.busy || a.busy === "pm"} onClick={async () => { await push.disable(); await a.run("pm", () => api.setPushMode("off").then(onChanged), "Wyłączono"); }}>Wyłącz</button>
        </div>
      ) : (
        <button className="cr-btn primary block" disabled={push.busy || blocked}
          onClick={async () => { await push.enable(); await a.run("pm", () => api.setPushMode("all").then(onChanged), "Włączono — dostaniesz push przy transakcji"); }}>
          {push.busy ? "Włączam…" : "🔔 Włącz powiadomienia na tym telefonie"}
        </button>
      )}
      {push.message && <div className="cr-msg">{push.message}</div>}
      {a.msg && <div className={`cr-msg ${a.msg.ok ? "ok" : "err"}`}>{a.msg.t}</div>}
    </div>
  );
}

export function SterDrawer({ status, onChanged, onClose }: { status: StatusResponse; onChanged: () => void; onClose: () => void }) {
  const paused = status.crypto_enabled ? !!status.crypto_paused : status.is_paused;
  const halted = !!status.is_halted;
  const dotCol = halted ? "var(--cr-down)" : paused ? "var(--cr-warn)" : "var(--cr-up)";

  // POWRÓT ze STER: sprzętowy „wstecz" (Android / gest na telefonie) i Escape
  // zamykają szufladę zamiast wychodzić z apki. Wypychamy jeden wpis historii na
  // wejściu i zdejmujemy go przy zamknięciu — bez tego „wstecz" opuszczał całą
  // apkę i nie było jak wrócić do poprzedniego ekranu (zgłoszone przez użytkownika).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    window.history.pushState({ crSter: true }, "");
    const onPop = () => onCloseRef.current();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCloseRef.current(); };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
      // Zamknięto przyciskiem (nie „wstecz") -> zdejmij nasz wpis, żeby historia
      // była czysta. Gdy zamknięto „wstecz", wpisu już nie ma -> nic nie robimy.
      if (window.history.state && (window.history.state as { crSter?: boolean }).crSter) {
        window.history.back();
      }
    };
  }, []);

  return (
    <>
      <div className="cr-scrim" onClick={onClose} />
      <aside className="cr-drawer" role="dialog" aria-label="Sterowanie botem">
        <div className="cr-drawer-head">
          <h2>⛭ Ster</h2>
          <button className="x" onClick={onClose} aria-label="Zamknij sterowanie">✕ Zamknij</button>
        </div>
        <div className="cr-drawer-body">
          <div className="cr-ster-who">
            <span className="dot" style={{ background: dotCol }} />
            teraz steruje <b style={{ color: dotCol }}>{halted ? "BEZPIECZNIK (HALT)" : paused ? "TY (wstrzymany)" : "BOT"}</b>
          </div>
          <EngineSection status={status} onChanged={onChanged} />
          <PushSection status={status} onChanged={onChanged} />
          <ReconcileSection status={status} onChanged={onChanged} />
          <ConnectKrakenSection onChanged={onChanged} />
          <PanicSection onChanged={onChanged} />
          <ManualSection status={status} onChanged={onChanged} />
          <DepositSection onChanged={onChanged} />
          <DrySection status={status} />
          <LimitsSection status={status} />
          <button className="cr-drawer-back" onClick={onClose}>← Wróć do pulpitu</button>
        </div>
      </aside>
    </>
  );
}
