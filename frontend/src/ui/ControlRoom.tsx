import { useEffect, useMemo, useState } from "react";
import {
  api, CoinsResponse, Decision, HistoryResponse, HistoryTrade, KnowledgeResponse,
  PortfolioResponse, PositionPlan, StatusResponse, withShare,
} from "../api/client";
import { ago, money, money0, pct, PnlBand } from "./kit";
import { DecRow, extract, Leg, PositionCard } from "./Console";

/* =============================================================================
   CONTROL ROOM — ekrany nowego interfejsu nadzoru bota krypto (paper).
   Trzy zasady: KONTROLA · WIDOCZNOŚĆ · TRANSPARENTNOŚĆ.
   - StatusBar: stan systemu zawsze na wierzchu + szybka pauza.
   - Cockpit: „czy wszystko gra?" w 3 sekundy.
   - Flow: pozycje (teza/stop/cel) scalone z feedem decyzji „dlaczego".
   - Verdict: jedna uczciwa ocena — bot vs trzymanie BTC, z licznikiem próbki.
   - Brain: pamięć bota (playbook/lekcje) + puls rynku, który bot widzi.
   ============================================================================= */

export type CrView = "kokpit" | "flow" | "verdict" | "coins" | "brain" | "stat";
type PrimaryVenue = "alpaca" | "crypto";

function primaryVenueOf(status: StatusResponse): PrimaryVenue {
  return status.crypto_enabled ? "crypto" : "alpaca";
}
function pausedOf(status: StatusResponse): boolean {
  return status.crypto_enabled ? !!status.crypto_paused : status.is_paused;
}
function investedOf(status: StatusResponse): number {
  const a = status.account;
  return a ? (a.equity_positions_value ?? 0) + (a.extended_positions_value ?? 0) + (a.crypto_positions_value ?? 0) : 0;
}

/* ──────────────────────────── STATUS BAR ───────────────────────────────── */
export function StatusBar({ status, lastCycleIso, onChanged }: {
  status: StatusResponse; lastCycleIso: string | null; onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const venue = primaryVenueOf(status);
  const paused = pausedOf(status);
  const halted = !!status.is_halted;
  const acc = status.account;
  const invPct = acc && acc.total_value > 0 ? Math.round((investedOf(status) / acc.total_value) * 100) : 0;
  const stateCls = halted ? "halt" : paused ? "paused" : "live";
  const stateTxt = halted ? "HALT" : paused ? "PAUZA" : "ŻYJE";
  async function toggle() {
    setBusy(true);
    try { await (paused ? api.resume(venue) : api.pause(venue)); onChanged(); }
    finally { setBusy(false); }
  }
  const dayUp = (status.day_pnl_pct ?? 0) >= 0;
  const botNet = status.trading_pnl.total_usd - (status.crypto_fees?.total ?? 0);
  const botUp = botNet >= 0;
  return (
    <div className="cr-top">
      <div className="cr-sys">
        <span className="cr-brand"><span className="cr-brand-dot" />GIEL<b>DAREK</b></span>
        <span className={`cr-state ${stateCls}`}><span className="dot" />{stateTxt}</span>
        {status.crypto_venue_health?.configured === "kraken" && (
          <span className="cr-venue" title="Noga krypto rozlicza w EUR na Kraken (spot)">🐙 Kraken · EUR</span>
        )}
        {lastCycleIso && <span className="cr-cyc">skan <b>{ago(lastCycleIso)}</b></span>}
        <span className="cr-sys-sp" />
        <span className={`cr-paper ${status.mode === "live" ? "live" : ""}`}>{status.mode === "live" ? "🔴 LIVE" : "PAPER"}</span>
        <button className={`cr-pausebtn ${paused || halted ? "resume" : ""}`} disabled={busy} onClick={toggle}>
          {busy ? "…" : halted ? "▶ Odblokuj" : paused ? "▶ Wznów" : "❚❚ Pauza"}
        </button>
      </div>
      <div className="cr-nums">
        <div className="cr-num"><span className="k">Konto</span><span className="v big">{acc ? money0(acc.total_value) : "…"}</span></div>
        <div className="cr-num"><span className="k">Dziś</span><span className={`v ${dayUp ? "up" : "down"}`}>{status.day_pnl_pct == null ? "—" : pct(status.day_pnl_pct)}</span></div>
        <div className="cr-num"><span className="k">Zysk bota</span><span className={`v ${botUp ? "up" : "down"}`} title="po prowizji">{botUp ? "+" : "−"}{money0(Math.abs(botNet))}</span></div>
      </div>
    </div>
  );
}

/* ─────────────── wspólne: zapas do auto-stopu (ryzyko „paliwo") ─────────── */
function riskFuel(status: StatusResponse) {
  const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
  const dayProx = status.daily_loss_limit_pct > 0 && status.day_pnl_pct != null
    ? clamp01(Math.max(0, -status.day_pnl_pct) / status.daily_loss_limit_pct) : 0;
  const weekProx = status.weekly_loss_limit_pct > 0 && status.week_pnl_pct != null
    ? clamp01(Math.max(0, -status.week_pnl_pct) / status.weekly_loss_limit_pct) : 0;
  const acc = status.account;
  const ddPct = acc && status.peak_account_value > 0 && acc.total_value > 0
    ? (status.peak_account_value - acc.total_value) / status.peak_account_value * 100 : 0;
  const ddProx = status.max_drawdown_halt_pct > 0 ? clamp01(ddPct / status.max_drawdown_halt_pct) : 0;
  const used = status.is_halted ? 1 : Math.max(dayProx, weekProx, ddProx);
  const which = ddProx >= dayProx && ddProx >= weekProx ? { name: "obsunięcia od szczytu", limit: status.max_drawdown_halt_pct }
    : dayProx >= weekProx ? { name: "dziennego limitu straty", limit: status.daily_loss_limit_pct }
    : { name: "tygodniowego limitu straty", limit: status.weekly_loss_limit_pct };
  const cls = used >= 0.66 ? "hi" : used >= 0.33 ? "mid" : "ok";
  return { used, which, cls, ddPct };
}

/* ──────────────────────────────── KOKPIT ───────────────────────────────── */
function EntryGateBanner() {
  const [g, setG] = useState<import("../api/client").EntryGateResponse | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => api.entryGate().then((r) => alive && setG(r)).catch(() => { /* best-effort */ });
    load();
    const t = setInterval(load, 20000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  if (!g) return null;
  const blocked = g.verdict === "blocked";
  return (
    <div className={`cr-gate ${blocked ? "blocked" : "scan"}`}>
      <span className="ico">{blocked ? "⛔" : "🔎"}</span>
      <div className="txt">
        <b>Nowe wejścia: {blocked ? "wstrzymane" : "skanuję"}</b> — {g.message}
        {g.engine_note && <span className="note">silnik: {g.engine_note}</span>}
        {g.gate_audit?.paralysis_risk && (
          <span className="note" style={{ color: "var(--cr-warn)" }}>⚠ ryzyko paraliżu: {g.gate_audit.note}</span>
        )}
      </div>
    </div>
  );
}

// #40 Jawny rozdział realized: „nowa era" vs „zaszłości (blowout)" — koniec mylenia
// −$378k ze starego HYPE z wynikiem obecnej strategii.
function RealizedSplitNote() {
  const [r, setR] = useState<import("../api/client").RealizedSplitResponse | null>(null);
  useEffect(() => {
    let alive = true;
    api.realizedSplit().then((x) => alive && setR(x)).catch(() => { /* best-effort */ });
    return () => { alive = false; };
  }, []);
  if (!r || (r.legacy_count === 0 && r.epoch_count === 0)) return null;
  const sign = (v: number) => (v >= 0 ? "+" : "−");
  const hasLegacy = r.legacy_count > 0 && Math.abs(r.legacy_usd) > 1;
  return (
    <div className="cr-panel">
      <div className="cr-ph"><h3>Zrealizowane: nowa era vs zaszłości</h3><span className="note">od epoki strategii · reszta = blowout</span></div>
      <div className="cr-vs" style={{ marginBottom: 0 }}>
        <div className="side">
          <div className="k">Nowa era (od epoki)</div>
          <div className={`v ${r.epoch_usd >= 0 ? "up" : "down"}`}>{sign(r.epoch_usd)}{money(Math.abs(r.epoch_usd))}</div>
          <div className="s">{r.epoch_count} zamknięć — to liczy się do werdyktu</div>
        </div>
        {hasLegacy && (
          <>
            <div className="vsmid">vs</div>
            <div className="side">
              <div className="k">Zaszłości (blowout)</div>
              <div className="v down" style={{ opacity: 0.7 }}>{sign(r.legacy_usd)}{money(Math.abs(r.legacy_usd))}</div>
              <div className="s">{r.legacy_count} zamknięć sprzed epoki — NIE oceniaj po tym</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// #2/#39 Wykres equity: strategia vs trzymanie BTC vs DCA BTC, wszystkie
// znormalizowane do 100 w t0 (porównywalne % mimo różnych skal $).
function EquityVsBtcChart() {
  const [d, setD] = useState<import("../api/client").EquitySeriesResponse | null>(null);
  useEffect(() => {
    let alive = true;
    api.equitySeries(30).then((r) => alive && setD(r)).catch(() => { /* best-effort */ });
    return () => { alive = false; };
  }, []);
  if (!d || d.points.length < 2) {
    return <div className="gd-band-empty">Zbieram serię equity vs BTC…</div>;
  }
  const base = d.points[0].strategy || 1;
  const w = 1000, h = 150, pad = 8;
  const norm = (v: number) => (v / base) * 100;
  const sVals = d.points.map((p) => norm(p.strategy));
  const hVals = d.points.map((p) => (p.hold_btc == null ? null : norm(p.hold_btc)));
  const cVals = d.points.map((p) => (p.dca_btc == null ? null : norm(p.dca_btc)));
  const flat = [...sVals, ...hVals, ...cVals].filter((v): v is number => v != null);
  const min = Math.min(...flat), max = Math.max(...flat);
  const range = max - min || 1;
  const x = (i: number) => pad + (i / (d.points.length - 1)) * (w - 2 * pad);
  const y = (v: number) => h - pad - ((v - min) / range) * (h - 2 * pad);
  const path = (vals: (number | null)[]) => {
    let out = "", pen = false;
    vals.forEach((v, i) => {
      if (v == null) { pen = false; return; }
      out += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
      pen = true;
    });
    return out.trim();
  };
  const y100 = y(100);
  const sm = d.summary;
  const fmt = (p: number | null) => (p == null ? "—" : `${p >= 0 ? "+" : ""}${p.toFixed(1)}%`);
  return (
    <div className="cr-eqchart">
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
        <line x1={pad} y1={y100} x2={w - pad} y2={y100} stroke="var(--cr-line-2)" strokeWidth="1" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        <path d={path(hVals)} fill="none" stroke="var(--cr-dim)" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
        <path d={path(cVals)} fill="none" stroke="var(--cr-warn)" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
        <path d={path(sVals)} fill="none" stroke="var(--cr-accent-bright)" strokeWidth="2.6" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="cr-eq-leg">
        <span className="lg s"><i /> strategia <b>{fmt(sm.strategy_pct)}</b></span>
        <span className="lg h"><i /> trzymanie BTC <b>{fmt(sm.hold_btc_pct)}</b></span>
        <span className="lg c"><i /> DCA BTC <b>{fmt(sm.dca_btc_pct)}</b></span>
      </div>
    </div>
  );
}

// Filar INFORMACJA — „bot czyta 24/7": świeże katalizatory (hacki) + decyzja bota.
function CatalystsPanel() {
  const [d, setD] = useState<import("../api/client").CatalystsResponse | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => api.catalysts(7).then((r) => alive && setD(r)).catch(() => { /* best-effort */ });
    load();
    const t = setInterval(load, 60000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  if (!d) return null;
  const badge = (a: string) =>
    a === "exit_now" ? { t: "DE-RISK", c: "var(--cr-down)" }
    : a === "block_entry" ? { t: "BLOKUJ", c: "var(--cr-warn)" }
    : a === "reduce" ? { t: "REDUKUJ", c: "var(--cr-warn)" }
    : { t: "alert", c: "var(--cr-dim)" };
  return (
    <div className="cr-panel cr-cat" style={{ marginTop: 12 }}>
      <div className="cr-ph">
        <h3>👁 Bot czyta 24/7</h3>
        <span className="note">katalizatory · {d.enabled ? (d.mode === "act" ? "reaguje" : "tryb alertów") : "podgląd (wył.)"} · {d.window_days} dni</span>
      </div>
      <div className="cr-cat-sum">
        <span>{d.count} zdarzeń</span><span className="sep">·</span>
        <span className="down">{d.acted} akcji</span><span className="sep">·</span>
        <span className="dim">{d.alerts} alertów</span>
        {d.held.length > 0 && <><span className="sep">·</span><span className="dim">trzymane: {d.held.join(", ")}</span></>}
      </div>
      {d.items.length ? (
        <div className="cr-cat-list">
          {d.items.slice(0, 8).map((it, i) => {
            const b = badge(it.action);
            return (
              <div key={i} className="cr-cat-row" title={it.reason}>
                <span className="sev" style={{ background: `rgba(224,151,90,${0.15 + it.severity * 0.5})` }}>{Math.round(it.severity * 100)}</span>
                <span className="hl">{it.headline}</span>
                <span className="act" style={{ color: b.c }}>{it.symbol ? `${it.symbol} ` : ""}{b.t}</span>
              </div>
            );
          })}
        </div>
      ) : <p className="cr-empty">Cicho — brak świeżych katalizatorów w oknie.</p>}
    </div>
  );
}

// #6/#7 Lejek wejścia: ile kandydatów odpadło NA KTÓREJ bramce w ostatnich 7 dniach.
// Odpowiada wprost na „automat stoi — dlaczego nie wchodzi": pokazuje bramkę, która dławi.
function EntryFunnelPanel() {
  const [f, setF] = useState<import("../api/client").EntryFunnelResponse | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => api.entryFunnel(7).then((r) => alive && setF(r)).catch(() => { /* best-effort */ });
    load();
    const t = setInterval(load, 30000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  if (!f) return null;
  const maxC = Math.max(1, ...f.gates.map((g) => g.count));
  return (
    <div className="cr-panel cr-funnel" style={{ marginTop: 12 }}>
      <div className="cr-ph"><h3>Lejek wejścia</h3><span className="note">dlaczego (nie) wchodzi · {f.window_days} dni</span></div>
      <div className="cr-funnel-head">{f.headline}</div>
      <div className="cr-funnel-stages">
        <span className="st">ocen: <b>{f.evaluated}</b></span>
        <span className="sep">→</span>
        <span className="st">bez sygnału: <b>{f.holds}</b></span>
        <span className="sep">→</span>
        <span className="st">chciał wejść: <b>{f.buy_attempts}</b></span>
        <span className="sep">→</span>
        <span className="st up">weszło: <b>{f.entered}</b></span>
        <span className="sep">·</span>
        <span className="st down">zdławione: <b>{f.blocked}</b></span>
        {f.exits > 0 && (
          <><span className="sep">·</span><span className="st">wyszło: <b>{f.exits}</b></span></>
        )}
        {f.fill_rate != null && (
          <><span className="sep">·</span><span className="st">fill-rate: <b>{Math.round(f.fill_rate * 100)}%</b></span></>
        )}
      </div>
      {f.gates.length > 0 ? (
        <div className="cr-funnel-bars">
          {f.gates.map((g) => (
            <div key={g.key} className="cr-fb" title={f.samples[g.key] || g.label}>
              <span className="lbl">{g.label}</span>
              <span className="bar"><i style={{ width: `${Math.max(6, Math.round((g.count / maxC) * 100))}%` }} /></span>
              <span className="c">{g.count}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="cr-empty">Brak zdławionych wejść w oknie — żadna bramka nie blokowała.</p>
      )}
    </div>
  );
}

// Fix #1: głośny baner, gdy baza transakcji rozjeżdża się z realnym kontem brokera.
// Geneza: baza myślała, że trzymamy ~$476k crypto, broker widział ~$110k (rozjazd
// ~$366k), a „zysk bota" pokazywał +$1 174 przy koncie −27%. Teraz to NIE przejdzie
// po cichu — wynik automatu zaniża stratę zjedzoną po stronie kupna (niepłynne fille).
function ReconciliationBanner({ status }: { status: StatusResponse }) {
  const r = status.reconciliation;
  if (!r || r.reconciled) return null;
  const top = (r.by_symbol ?? []).slice(0, 3);
  return (
    <div className="cr-recon-banner">
      ⚠️ <b>Rozjazd bazy z brokerem: {r.residual_usd >= 0 ? "+" : "−"}{money0(Math.abs(r.residual_usd))}</b> — baza myśli, że trzymamy {money0(r.ledger_crypto_usd)} crypto, a broker widzi {money0(r.broker_crypto_usd)}. „Zysk bota" może zaniżać stratę zjedzoną po stronie KUPNA (niepłynne, przepłacone fille).
      {top.length > 0 && (
        <span className="syms">{top.map((s) => `${s.symbol}: ${s.diff_usd >= 0 ? "+" : "−"}${money0(Math.abs(s.diff_usd))}`).join(" · ")}</span>
      )}
    </div>
  );
}

// R28/R38: nagłówek-uczciwość ZAWSZE na wierzchu. Jedna prawda: bijemy BTC? na ilu
// zamknięciach? od kiedy? Jeśli księgi rozjechane z brokerem — mówi to wprost, zanim
// ktokolwiek spojrzy na „zysk". Koniec z „+$1k" przy koncie −39%.
function HonestyHeader({ status }: { status: StatusResponse }) {
  const h = status.honesty;
  if (!h) return null;
  const bench = h.benchmark || "BTC";
  const a = h.alpha_pct_vs_btc;
  const days = h.days_since_last_entry;
  let cls = "neu", txt = "za mało danych na werdykt";
  if (!h.reconciled) { cls = "bad"; txt = "⚠ księgi rozjechane z brokerem"; }
  // #38 backlog: gdy silnik NIC nie trzyma — mów „BEZCZYNNY", nie trąb fałszywą alfą.
  else if (h.status === "idle") {
    cls = "warn";
    txt = "👁 Czuwa — skanuje rynek, czeka na setup" + (days != null ? ` (bez wejścia ${days} dni)` : "");
  }
  else if (h.closed_trades >= 1 && h.beats_btc !== null) {
    cls = h.beats_btc ? "good" : "bad";
    txt = (h.beats_btc ? `bije trzymanie ${bench}` : `przegrywa z trzymaniem ${bench}`)
      + (a != null ? ` (${a >= 0 ? "+" : ""}${a.toFixed(1)}%)` : "");
  }
  return (
    <div className={`cr-honesty ${cls}`}>
      <span className="q">{h.status === "idle" ? "Stan silnika" : `Bijemy ${bench}?`}</span>
      <b className="a">{txt}</b>
      <span className="meta">{h.closed_trades}/50 zamknięć{h.since ? ` · od ${String(h.since).slice(0, 10)}` : ""}{h.closed_trades > 0 && !h.sample_sufficient ? " · próbka za mała" : ""}</span>
    </div>
  );
}

// Slim pasek postępu paper → żywy handel (zastępuje ciężki „Quest" z pierścieniem).
// Jedna linia: ile celów gotowych + cienki pasek + kropki stanu. Szczegół w tooltipie.
function PaperLiveStrip() {
  const [d, setD] = useState<import("../api/client").GoLiveResponse | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let alive = true;
    api.goLive().then((r) => alive && setD(r)).catch(() => { /* best-effort */ });
    return () => { alive = false; };
  }, []);
  if (!d) return null;
  const pct = Math.round((d.met / Math.max(1, d.total)) * 100);
  return (
    <div className={`cr-plstrip ${d.go_live ? "ready" : ""}`}>
      <button className="cr-plstrip-top" onClick={() => setOpen((o) => !o)}>
        <span className="lbl">🐙 Dowody skuteczności <small>na żywo · €120 Kraken spot</small></span>
        {d.go_live
          ? <span className="cr-chip on">KOMPLET ✓</span>
          : <span className="n">{d.met}/{d.total} dowodów <i className="chev">{open ? "▲" : "▼"}</i></span>}
      </button>
      <div className="cr-plstrip-bar"><i style={{ width: `${Math.max(3, pct)}%` }} /></div>
      {open && (
        <div className="cr-plstrip-obj">
          {d.criteria.map((c) => {
            const cls = c.met ? "met" : c.pending ? "lock" : "now";
            const ic = c.met ? "✓" : c.pending ? "🔒" : "◆";
            return (
              <div key={c.key} className={`cr-o ${cls}`}>
                <span className="ic">{ic}</span><span className="lbl">{c.label}</span><span className="val">{c.value}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// „Jak gramy na Kraken" — zwięzła karta strategii: spot EUR, przewaga = informacja,
// long-only (spot = bez shortów), gra na żywo. Rozwijana, żeby nie zaśmiecać.
function StrategyCard() {
  const [open, setOpen] = useState(false);
  const rows: Array<[string, string]> = [
    ["Rynek", "Kraken spot, rozliczenie w EUR — realne monety, bez dźwigni i futures."],
    ["W co wchodzimy", "Płynne pary EUR ze skanera (BTC, ETH, SOL, LINK…), pozycje long (kupno)."],
    ["Przewaga", "INFORMACJA — bot czyta katalizatory 24/7 (hacki, odblokowania). Nie zgaduje ceny."],
    ["Obrona", "Spot = bez shortów. Twarde stopy i cele, filtr spreadu, blok wejścia przy świeżym haku, auto-halt przy stracie."],
    ["Tryb", "Na żywo — realne €120 na Kraken spot. Mechanika gra sama; LLM (Sonnet) na razie off."],
  ];
  return (
    <div className="cr-strat">
      <button className="cr-strat-top" onClick={() => setOpen((o) => !o)}>
        <span className="t">🎯 Jak gramy na Kraken <small>spot · EUR · przewaga = informacja</small></span>
        <i className="chev">{open ? "▲" : "▼"}</i>
      </button>
      {open && (
        <div className="cr-strat-body">
          {rows.map(([k, v]) => (
            <div key={k} className="row"><b>{k}</b><span>{v}</span></div>
          ))}
        </div>
      )}
    </div>
  );
}

export function Cockpit({ status, portfolio, decisions, onGoFlow, onGoVerdict }: {
  status: StatusResponse; portfolio: PortfolioResponse | null; decisions: Decision[];
  onGoFlow: () => void; onGoVerdict: () => void;
}) {
  const acc = status.account;
  const total = acc?.total_value ?? 0;
  const invPct = acc && acc.total_value > 0 ? Math.round((investedOf(status) / acc.total_value) * 100) : 0;
  const totalUp = (acc?.total_value ?? 0) >= (portfolio?.inception?.total_value_usdt ?? acc?.total_value ?? 0);
  const fuel = riskFuel(status);
  const sc = portfolio?.scorecard ?? null;

  // „Co bot robi teraz" — najświeższa decyzja (często HOLD-heartbeat „czuwam").
  const latest = decisions[0] ?? null;
  const doingTxt = status.is_halted
    ? (status.halted_reason || "Bezpiecznik zatrzymał bota.")
    : (latest?.reasoning || "Czuwam — skanuję rynek, czekam na sygnał wejścia.");
  const doingIco = status.is_halted ? "⛔" : latest?.action === "BUY" ? "🟢" : latest?.action === "SELL" ? "🔴" : "👁";

  // Werdykt-skrót: bot vs trzymanie BTC (benchmark ze scorecard).
  const alphaPct = sc?.alpha_pct ?? null;
  const vShort = sc && sc.closed_trades >= 0
    ? (sc.closed_trades < 50
        ? `Za mało danych na werdykt — ${sc.closed_trades}/50 zamknięć`
        : alphaPct == null ? "Brak benchmarku do porównania"
        : `${alphaPct >= 0 ? "Bije" : "Przegrywa z"} trzymaniem ${sc.benchmark_symbol}: ${alphaPct >= 0 ? "+" : ""}${alphaPct.toFixed(1)}pp`)
    : "Zbieram wynik…";

  return (
    <div className="cr-screen">
      {status.mode === "live" && (
        <div className="cr-live-banner">🔴 <b>HANDEL NA ŻYWO</b> — realna gotówka €120 na Kraken. Zlecenia są prawdziwe. Stop od ręki: STER → Pauza.</div>
      )}
      <HonestyHeader status={status} />
      {status.is_halted && status.halted_reason && (
        <div className="cr-halt-banner">⛔ <b>Bezpiecznik zatrzymał bota.</b> {status.halted_reason} — otwórz STER i naciśnij „Odblokuj", żeby wznowić i wyzerować punkty odniesienia.</div>
      )}

      <div className="cr-hero">
        <span className="lbl">Wartość konta <em>· Kraken spot · EUR</em></span>
        <div className={`val ${totalUp ? "up" : "down"}`}>{acc ? money0(total) : "…"}</div>
        <div className="deltas">
          <span className="delta">dziś <b className={(status.day_pnl_pct ?? 0) >= 0 ? "up" : "down"}>{status.day_pnl_pct == null ? "—" : pct(status.day_pnl_pct)}</b> <small>(wycena)</small></span>
          <span className="delta">tydzień <b className={(status.week_pnl_pct ?? 0) >= 0 ? "up" : "down"}>{status.week_pnl_pct == null ? "—" : pct(status.week_pnl_pct)}</b></span>
          <span className="delta">zysk bota <b className={status.trading_pnl.total_usd >= 0 ? "up" : "down"}>{status.trading_pnl.total_usd >= 0 ? "+" : "−"}{money(Math.abs(status.trading_pnl.total_usd))}</b></span>
        </div>
      </div>

      <PaperLiveStrip />
      <StrategyCard />

      <div className="cr-doing">
        <span className="ico">{doingIco}</span>
        <div className="txt">{doingTxt}<span className="when">{latest ? ago(latest.timestamp) : "na żywo"} · bot {pausedOf(status) ? "wstrzymany" : "pilnuje"}</span></div>
      </div>

      {/* Filar INFORMACJA na wierzchu (UX#11) — przewaga „bot czyta 24/7" */}
      <CatalystsPanel />

      <div className="cr-grid c2">
        <div className="cr-panel">
          <div className="cr-ph"><h3>Zapas do auto-stopu</h3><span className="note">kiedy bot sam się wstrzyma</span></div>
          <div className="cr-fuel">
            <div className="cr-fuel-row">
              <span className="lbl">wykorzystane ryzyko <b>{Math.round(fuel.used * 100)}%</b> {fuel.which.name}</span>
            </div>
            <div className="cr-fuel-bar"><i className={fuel.cls} style={{ width: `${Math.max(3, Math.round(fuel.used * 100))}%` }} /></div>
            <div className="cr-fuel-note">
              Limity: dzień −{status.daily_loss_limit_pct}% · tydzień −{status.weekly_loss_limit_pct}% · obsunięcie −{status.max_drawdown_halt_pct}%.
              {status.is_halted ? " Automat ZATRZYMANY." : fuel.used < 0.33 ? " Daleko do stopów — spokojnie." : fuel.used < 0.66 ? " Jest zapas, ale bez luzu." : " Blisko bezpiecznika — ostrożnie."}
            </div>
            <div className="cr-fuel-note" style={{ marginTop: 4 }}>
              Najbliżej: <b>{fuel.which.name}</b> · od szczytu −{fuel.ddPct.toFixed(1)}% ·
              gotówka {acc ? money0(acc.cash) : "—"} <small>(Kraken spot — bez dźwigni)</small>
            </div>
          </div>
        </div>
        <div className="cr-minis">
          <div className="cr-mini"><span className="k">W grze</span><span className="v">{invPct}%</span><span className="s">{money0(investedOf(status))}</span></div>
          <div className="cr-mini"><span className="k">Gotówka</span><span className="v">{acc ? money0(acc.cash) : "…"}</span><span className="s">czeka na wejścia</span></div>
          <div className="cr-mini"><span className="k">Już wzięte</span><span className={`v ${status.trading_pnl.realized_usd >= 0 ? "up" : "down"}`}>{status.trading_pnl.realized_usd >= 0 ? "+" : "−"}{money0(Math.abs(status.trading_pnl.realized_usd))}</span><span className="s">zaksięgowane</span></div>
          <div className="cr-mini"><span className="k">Na otwartych</span><span className={`v ${status.trading_pnl.unrealized_usd >= 0 ? "up" : "down"}`}>{status.trading_pnl.unrealized_usd >= 0 ? "+" : "−"}{money0(Math.abs(status.trading_pnl.unrealized_usd))}</span><span className="s">wycena</span></div>
          <div className="cr-mini"><span className="k">Prowizje</span><span className="v">{money(status.crypto_fees?.total ?? 0)}</span><span className="s">dziś {money(status.crypto_fees?.today ?? 0)}</span></div>
        </div>
      </div>

      <button className="cr-vshort" onClick={onGoVerdict}>
        <span className="l"><div className="t">Werdykt: aktywny handel vs trzymanie BTC</div><div className="s">{vShort}</div></span>
        <span className="r">pełny werdykt →</span>
      </button>

      <div className="cr-panel" style={{ marginTop: 12 }}>
        <div className="cr-ph"><h3>Ostatnie decyzje</h3><button className="cr-prop-mut" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--cr-accent)" }} onClick={onGoFlow}>wszystkie →</button></div>
        {decisions.length ? (
          <div className="gd-stream">{decisions.slice(0, 3).map((d) => <DecRow key={d.id} d={d} />)}</div>
        ) : <p className="cr-empty">Jeszcze brak decyzji w tym oknie.</p>}
      </div>
    </div>
  );
}

/* ─────────────────── POZYCJE & DECYZJE (Flow) ──────────────────────────── */
export function Flow({ status, alpaca, extended, decisions, onChanged }: {
  status: StatusResponse; alpaca: PortfolioResponse | null; extended: PortfolioResponse | null;
  decisions: Decision[]; onChanged: () => void;
}) {
  const primary = primaryVenueOf(status);
  const positions = [...extract(alpaca, "sesja", primary), ...extract(extended, "poza")].sort((a, b) => b.value - a.value);
  const invested = positions.reduce((s, p) => s + p.value, 0);
  const [plans, setPlans] = useState<Record<string, PositionPlan>>({});
  const [filter, setFilter] = useState<"all" | "acts">("all");
  const hasA = !!alpaca?.current, hasE = !!extended?.current;

  useEffect(() => {
    let dead = false;
    (async () => {
      const map: Record<string, PositionPlan> = {};
      const legs: Array<[Leg, "alpaca" | "extended" | "crypto"]> = [];
      if (hasA) legs.push(["sesja", primary]);
      if (hasE) legs.push(["poza", "extended"]);
      await Promise.all(legs.map(async ([leg, venue]) => {
        try { const r = await api.positionPlans(venue); r.positions.forEach((pp) => (map[`${leg}:${pp.asset}`] = pp)); } catch { /* best effort */ }
      }));
      if (!dead) setPlans(map);
    })();
    return () => { dead = true; };
  }, [hasA, hasE, invested, primary]);

  const states = positions.map((p) => plans[`${p.leg}:${p.asset}`]?.sell_plan?.state);
  const ripe = states.filter((s) => s === "profit_ready" || s === "sell_now").length;
  const climbing = states.filter((s) => s === "climbing").length;
  const nearStop = states.filter((s) => s === "near_stop").length;
  const bypassPct = status.profiles.alpaca.min_hold_profit_bypass_pct;
  const marketOpen = !!status.crypto_enabled || status.market_session === "regular";
  const shown = filter === "acts" ? decisions.filter((d) => d.action !== "HOLD") : decisions;

  return (
    <div className="cr-screen">
      <div className="cr-screen-head"><h2>Pozycje &amp; decyzje</h2><span className="sub">co trzymam i dlaczego — teza, stop, cel oraz każda decyzja silnika</span></div>

      <div className="cr-posbar">
        <div className="i"><b>{money0(invested)}</b><small>w grze</small></div>
        <div className="i"><b className="up">{ripe}</b><small>🟢 do wzięcia</small></div>
        <div className="i"><b>{climbing}</b><small>↗ rośnie</small></div>
        <div className="i"><b className={nearStop ? "down" : ""}>{nearStop}</b><small>⚠ blisko stopu</small></div>
        <div className="i"><b>{positions.length}</b><small>otwartych</small></div>
      </div>

      <div className="cr-flow">
        <div>
          <div className="cr-ph"><h3>Otwarte pozycje</h3><span className="note">teza · stop · cel · „kiedy sprzedam"</span></div>
          {positions.length ? (
            <div className="gd-pcards">
              {positions.map((p) => (
                <PositionCard key={`${p.leg}:${p.asset}`} p={p} plan={plans[`${p.leg}:${p.asset}`]}
                  bypassPct={bypassPct} marketOpen={marketOpen} onChanged={onChanged}
                  editable override={status.exit_overrides?.[p.asset]} />
              ))}
            </div>
          ) : <p className="cr-empty">Brak otwartych pozycji — gotówka czeka na najlepsze wejścia.</p>}
        </div>
        <div>
          <EntryFunnelPanel />
          <div className="cr-ph" style={{ marginTop: 12 }}><h3>Dziennik decyzji</h3><span className="note">sygnał → próg → akcja</span></div>
          <div className="cr-decfilter">
            <button className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>Wszystko</button>
            <button className={filter === "acts" ? "on" : ""} onClick={() => setFilter("acts")}>Tylko akcje (kup/sprzedaj)</button>
          </div>
          {shown.length ? (
            <div className="gd-stream">{shown.slice(0, 24).map((d) => <DecRow key={d.id} d={d} />)}</div>
          ) : <p className="cr-empty">Brak decyzji pasujących do filtra.</p>}
        </div>
      </div>
    </div>
  );
}

/* ──────────────────────────────── WERDYKT ──────────────────────────────── */
export function Verdict({ status, portfolio }: { status: StatusResponse; portfolio: PortfolioResponse | null }) {
  const [hist, setHist] = useState<HistoryResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const primary = primaryVenueOf(status);

  useEffect(() => {
    let dead = false;
    (async () => { try { const r = await api.history(); if (!dead) setHist(r); } catch (e) { if (!dead) setErr(String(e)); } })();
    return () => { dead = true; };
  }, []);

  const sc = portfolio?.scorecard ?? null;
  // Mierzymy OD STARTU OBECNEJ STRATEGII (sc.stats_since — dla krypto po
  // blowoutcie 14-15.10), żeby werdykt/trafność/próbka nie liczyły błędu
  // operacyjnego. Pełna historia zostaje — tu tylko odcinamy ją do pomiaru.
  const epoch = sc?.stats_since ?? null;
  // Czysty baseline: filtr po dacie OTWARCIA pozycji (nie sprzedaży), spójnie z
  // backendem — pozycje z blowoutu (otwarte pod dźwignią) w całości wycięte.
  const closed = (hist?.trades ?? []).filter(
    (t) => (t.venue ?? "alpaca") === primary && (!epoch || !t.opened_at || t.opened_at >= epoch),
  );
  const n = closed.length || (sc?.closed_trades ?? 0);
  const TARGET = 50;
  const sumP = (arr: HistoryTrade[]) => arr.reduce((s, t) => s + t.pnl_usd, 0);
  const wins = closed.filter((t) => t.pnl_usd >= 0);
  const losses = closed.filter((t) => t.pnl_usd < 0);
  const avgWin = wins.length ? sumP(wins) / wins.length : null;
  const avgLoss = losses.length ? sumP(losses) / losses.length : null;
  const expectancy = closed.length ? sumP(closed) / closed.length : null;
  const winRate = closed.length ? (wins.length / closed.length) * 100 : (sc?.win_rate_pct ?? null);
  const payoff = avgWin != null && avgLoss != null && avgLoss !== 0 ? avgWin / Math.abs(avgLoss) : null;
  const alphaPct = sc?.alpha_pct ?? null;

  // OBRONA (live): największe obsunięcie konta w oknie historii (deposit-proof na
  // paper — bez dopłat). Druga oś werdyktu: ten system w backteście 10-letnim nie
  // bił BTC zwrotem, ale bronił kapitału DUŻO lepiej (mniejszy drawdown, wyższy
  // Calmar — patrz dziennik). Live liczymy to, co mamy: obsunięcie bota.
  const hist2 = portfolio?.history ?? [];
  let botMaxDd: number | null = null;
  if (hist2.length >= 3) {
    let peak = -Infinity, mdd = 0;
    for (const h of hist2) {
      const v = h.total_value_usdt;
      if (v > peak) peak = v;
      if (peak > 0) mdd = Math.max(mdd, (peak - v) / peak * 100);
    }
    botMaxDd = Math.round(mdd * 10) / 10;
  }

  // Werdykt ZWROTU (GO / NO / WAIT) — uczciwie wg próbki i alfy vs trzymanie BTC.
  let vcls = "wait", vbig = "Jeszcze nie wiadomo", vexpl = "";
  if (n < TARGET) {
    vcls = "wait"; vbig = "Jeszcze nie wiadomo";
    vexpl = `Za mało zamkniętych transakcji na werdykt zwrotu — ${n} z ${TARGET}. Nie oceniamy strategii na małej próbce (ani nie stroimy pod nią). Zbieramy dalej.`;
  } else if (alphaPct == null) {
    vcls = "wait"; vbig = "Brak porównania";
    vexpl = "Próbka jest, ale brakuje benchmarku do porównania z trzymaniem BTC.";
  } else if (alphaPct >= 0 && (expectancy ?? 0) > 0) {
    vcls = "go"; vbig = "Bije trzymanie BTC";
    vexpl = `Na ${n} zamknięciach aktywny handel wyprzedza zwykłe trzymanie ${sc?.benchmark_symbol} o ${alphaPct.toFixed(1)}pp, przy dodatniej wartości oczekiwanej. Ma sens.`;
  } else {
    vcls = "no"; vbig = "Za BTC na zwrocie";
    vexpl = `Na ${n} zamknięciach aktywny handel ${alphaPct < 0 ? `jest ${Math.abs(alphaPct).toFixed(1)}pp za trzymaniem ${sc?.benchmark_symbol}` : "nie ma dodatniej wartości oczekiwanej"} — na ZWROCIE. To nie cała ocena: patrz „Obrona kapitału" niżej (dyscyplina i stopy ważą tyle, co sam zwrot).`;
  }

  return (
    <div className="cr-screen">
      <div className="cr-screen-head"><h2>Werdykt</h2><span className="sub">dwie osie: ZWROT vs trzymanie BTC + OBRONA kapitału (drawdown)</span></div>
      {err && <div className="cr-halt-banner">{err}</div>}

      <div className={`cr-verdict ${vcls}`}>
        <span className="eyebrow">ocena GO / NO-GO · paper money</span>
        <div className="big">{vbig}</div>
        <div className="expl">{vexpl}</div>
        <div className="cr-sample">
          <div className="cr-sample-row"><span>próbka do wiarygodnego werdyktu</span><b>{n} / {TARGET} zamknięć</b></div>
          <div className="cr-sample-bar"><i style={{ width: `${Math.min(100, Math.round((n / TARGET) * 100))}%` }} /></div>
        </div>
      </div>

      {sc && (
        <div className="cr-vs">
          <div className="side"><div className="k">Bot (konto)</div><div className="v">{money0(sc.portfolio_value)}</div><div className="s">aktywny handel</div></div>
          <div className="vsmid">vs</div>
          <div className="side"><div className="k">Trzymanie {sc.benchmark_symbol}</div><div className="v">{sc.benchmark_value != null ? money0(sc.benchmark_value) : "—"}</div><div className="s">kup i trzymaj</div></div>
        </div>
      )}

      <div className="cr-panel flush">
        <div style={{ padding: "12px 14px" }} className="cr-ph"><h3>Equity vs trzymanie / DCA BTC</h3><span className="note">30 dni · wszystko = 100 w starcie</span></div>
        <div style={{ padding: "0 10px 10px" }}><EquityVsBtcChart /></div>
      </div>

      <div className="cr-panel">
        <div className="cr-ph"><h3>Obrona kapitału</h3><span className="note">druga oś oceny — nie tylko zwrot</span></div>
        <div className="cr-grid c2" style={{ marginTop: 2 }}>
          <div className="cr-metric">
            <span className="k">Największe obsunięcie (live)</span>
            <span className={`v ${botMaxDd == null ? "" : botMaxDd <= 30 ? "up" : "down"}`}>{botMaxDd == null ? "—" : `−${botMaxDd.toFixed(1)}%`}</span>
            <span className="s">{botMaxDd == null ? "za mało historii konta" : "od szczytu konta na Kraken"}</span>
          </div>
          <div className="cr-metric">
            <span className="k">Bezpieczniki</span>
            <span className="v">−{status.daily_loss_limit_pct}% / −{status.max_drawdown_halt_pct}%</span>
            <span className="s">auto-halt: dzień / obsunięcie od szczytu</span>
          </div>
        </div>
        <p className="cr-foot-note" style={{ padding: "8px 2px 0" }}>
          Filozofia systemu to przede wszystkim OBRONA kapitału (twarde stopy, auto-halt), nie maszynka do wyższego zwrotu niż BTC. Na Kraken dopiero zbieramy własny dowód — póki co 0 zamknięć, więc oceniamy proces i dyscyplinę, nie wynik.
        </p>
      </div>

      <div className="cr-panel flush">
        <div style={{ padding: "12px 14px" }} className="cr-ph"><h3>Zysk bota w czasie</h3><span className="note">bez Twoich wpłat — czysty wynik handlu</span></div>
        <div className="cr-band" style={{ border: "none", borderRadius: 0 }}><PnlBand series={portfolio?.pnl_history ?? []} /></div>
      </div>

      <div className="cr-grid c4">
        <div className="cr-metric"><span className="k">Wartość oczekiwana</span><span className={`v ${(expectancy ?? 0) >= 0 ? "up" : "down"}`}>{expectancy == null ? "—" : `${expectancy >= 0 ? "+" : "−"}${money(Math.abs(expectancy))}`}</span><span className="s">na 1 transakcję</span></div>
        <div className="cr-metric"><span className="k">Skuteczność</span><span className="v">{winRate == null ? "—" : `${Math.round(winRate)}%`}</span><span className="s">{wins.length}/{closed.length || "—"} na plus</span></div>
        <div className="cr-metric"><span className="k">Payoff</span><span className="v">{payoff == null ? "—" : `${payoff.toFixed(1)}×`}</span><span className="s">wygrana vs strata</span></div>
        <div className="cr-metric"><span className="k">Alfa vs BTC</span><span className={`v ${(alphaPct ?? 0) >= 0 ? "up" : "down"}`}>{alphaPct == null ? "—" : `${alphaPct >= 0 ? "+" : ""}${alphaPct.toFixed(1)}pp`}</span><span className="s">nad trzymaniem</span></div>
      </div>

      {n > 0 && avgWin != null && avgLoss != null && (
        <div className="cr-panel">
          <div className="cr-ph"><h3>Asymetria</h3><span className="note">to robi wynik przy trendach</span></div>
          <div className="cr-vs" style={{ marginBottom: 0 }}>
            <div className="side"><div className="k">śr. wygrana</div><div className="v up">+{money(avgWin)}</div></div>
            <div className="vsmid">vs</div>
            <div className="side"><div className="k">śr. strata</div><div className="v down">−{money(Math.abs(avgLoss))}</div></div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ──────────────────────────────── MÓZG ─────────────────────────────────── */
interface CryptoStructure {
  btc_funding_rate_pct?: number;
  btc_open_interest_change_24h_pct?: number;
  btc_long_short_ratio?: number;
  fear_greed?: number;
  fear_greed_label?: string;
}
function latestStructure(decisions: Decision[]): CryptoStructure | null {
  for (const d of decisions) {
    if (!d.market_context_snapshot || d.market_context_snapshot === "{}") continue;
    try {
      const o = JSON.parse(d.market_context_snapshot) as CryptoStructure;
      if (o && (o.btc_funding_rate_pct != null || o.fear_greed != null || o.btc_long_short_ratio != null || o.btc_open_interest_change_24h_pct != null)) return o;
    } catch { /* ignore */ }
  }
  return null;
}

const DOMAIN_ICON: Record<string, string> = {
  "Ryzyko i rozmiar": "⚖️", "Reżim i trend": "📈", "Funding i pozycjonowanie": "🔁",
  "Mikrostruktura i egzekucja": "🩻", "Sentyment i narracja": "🎭", "Proces i meta": "🧭",
};
function groupByDomain(rules: string[]): Array<{ domain: string; items: string[] }> {
  const order: string[] = [];
  const by = new Map<string, string[]>();
  for (const raw of rules) {
    const idx = raw.indexOf(" · ");
    const domain = idx > 0 ? raw.slice(0, idx) : "Ogólne";
    const text = idx > 0 ? raw.slice(idx + 3) : raw;
    if (!by.has(domain)) { by.set(domain, []); order.push(domain); }
    by.get(domain)!.push(text);
  }
  return order.map((domain) => ({ domain, items: by.get(domain)! }));
}

export function Coins() {
  const [data, setData] = useState<CoinsResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let dead = false;
    const load = async () => { try { const r = await api.coins(); if (!dead) { setData(r); setErr(null); } } catch (e) { if (!dead) setErr(String(e)); } };
    load();
    const t = setInterval(load, 30000);
    return () => { dead = true; clearInterval(t); };
  }, []);

  const CHIP: Record<string, { ico: string; label: string; cls: string }> = {
    won: { ico: "✅", label: "zysk", cls: "up" },
    lost: { ico: "🔻", label: "strata", cls: "down" },
    flat: { ico: "⚪", label: "na zero", cls: "" },
    watch: { ico: "👁", label: "obserwowana", cls: "" },
  };
  const s = data?.summary;

  return (
    <div className="cr-screen">
      <div className="cr-screen-head"><h2>Monety</h2><span className="sub">co bot widzi i czy na tym zarobił — bilans historyczny (zrealizowany)</span></div>
      {err && <div className="cr-halt-banner">{err}</div>}
      {!data ? (
        <p className="cr-empty">Liczę bilans per moneta…</p>
      ) : (
        <>
          <div className="cr-grid c4">
            <div className="cr-metric"><span className="k">Bilans łączny</span><span className={`v ${s!.total_realized_usd >= 0 ? "up" : "down"}`}>{s!.total_realized_usd >= 0 ? "+" : "−"}{money0(Math.abs(s!.total_realized_usd))}</span><span className="s">zaksięgowane</span></div>
            <div className="cr-metric"><span className="k">Na plus / minus</span><span className="v">{s!.won_count} / {s!.lost_count}</span><span className="s">z {s!.traded_count} handlowanych</span></div>
            <div className="cr-metric"><span className="k">W uniwersum</span><span className="v">{s!.universe_count}</span><span className="s">widziane teraz</span></div>
            <div className="cr-metric"><span className="k">Par z giełdy</span><span className="v">{s!.scanner_pool_size ?? "—"}</span><span className="s">cały dostępny rynek</span></div>
          </div>

          {s!.scanner_skips && Object.keys(s!.scanner_skips).length > 0 && (
            <p className="cr-foot-note" style={{ padding: "8px 2px 0" }}>
              Skaner: z {s!.scanner_pool_size ?? "?"} par zrankowano {s!.scanner_scored ?? "?"}. Reszta odpadła: {
                [
                  s!.scanner_skips.stablecoin ? `${s!.scanner_skips.stablecoin} stablecoin` : "",
                  s!.scanner_skips.illiquid ? `${s!.scanner_skips.illiquid} za cienkie (płynność)` : "",
                  s!.scanner_skips.too_few_bars ? `${s!.scanner_skips.too_few_bars} za mało historii` : "",
                  s!.scanner_skips.no_momentum ? `${s!.scanner_skips.no_momentum} bez momentum` : "",
                ].filter(Boolean).join(" · ") || "—"
              }.
            </p>
          )}

          {data.coins.length === 0 ? (
            <p className="cr-empty">Brak monet do pokazania — skaner jeszcze nie przebiegł i nic nie zamknięto.</p>
          ) : (
            <div className="cr-panel flush" style={{ marginTop: 12 }}>
              <div className="cr-coinlist">
                {data.coins.map((c) => {
                  const chip = CHIP[c.status] ?? CHIP.flat;
                  const signed = (v: number) => `${v >= 0 ? "+" : "−"}${money(Math.abs(v))}`;
                  return (
                    <div key={c.symbol} className="cr-coin">
                      <div className="cr-coin-main">
                        <span className="cr-coin-sym">{c.symbol.replace(/\/(USD|EUR)$/, "")}</span>
                        <span className={`cr-coin-chip ${chip.cls}`}>{chip.ico} {chip.label}</span>
                        {c.in_universe && <span className="cr-coin-chip">w uniwersum</span>}
                      </div>
                      <div className={`cr-coin-pnl ${c.realized_usd > 0 ? "up" : c.realized_usd < 0 ? "down" : ""}`}>
                        {c.closes > 0 ? signed(c.realized_usd) : "—"}
                      </div>
                      <div className="cr-coin-meta">
                        {c.closes > 0 ? (
                          <>
                            <span>{c.closes} zamknięć · {c.wins}W/{c.losses}L{c.win_rate != null ? ` · ${c.win_rate.toFixed(0)}%` : ""}</span>
                            {c.best_usd != null && c.worst_usd != null && (
                              <span className="dim">najlepsze {signed(c.best_usd)} · najgorsze {signed(c.worst_usd)}{c.last_at ? ` · ${ago(c.last_at)}` : ""}</span>
                            )}
                          </>
                        ) : (
                          <span className="dim">jeszcze nietknięta — bot ją widzi, czeka na setup</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          <p className="cr-foot-note">Bilans = zrealizowany P&amp;L metodą średniego kosztu (zamknięte pozycje). Nie obejmuje wyceny otwartych pozycji. „Obserwowana" = moneta w uniwersum skanera, jeszcze niehandlowana.</p>
        </>
      )}
    </div>
  );
}

function LearningPanel() {
  const [d, setD] = useState<import("../api/client").LearningResponse | null>(null);
  useEffect(() => {
    let alive = true;
    api.learning().then((r) => alive && setD(r)).catch(() => { /* best-effort */ });
    return () => { alive = false; };
  }, []);
  if (!d) return null;
  const trendChip = d.trend === "improving" ? { cls: "on", t: "📈 poprawia się" }
    : d.trend === "degrading" ? { cls: "off", t: "📉 pogarsza się" }
    : d.trend === "flat" ? { cls: "neu", t: "➖ płasko" }
    : { cls: "neu", t: "za mało danych" };
  const mi = d.meta_insight;
  const attrTop = [...d.attribution].slice(0, 3);
  const attrBot = [...d.attribution].reverse().slice(0, 3);
  return (
    <div className="cr-panel">
      <div className="cr-ph"><h3>Krzywa uczenia — czy bot się poprawia?</h3><span className={`cr-chip ${trendChip.cls}`}>{trendChip.t}</span></div>
      {d.expectancy_R != null && (
        <p className="cr-foot-note" style={{ padding: "2px 2px 0" }}>Expectancy na jednostkę ryzyka: <b style={{ color: d.expectancy_R >= 0 ? "var(--cr-up)" : "var(--cr-down)" }}>{d.expectancy_R >= 0 ? "+" : ""}{d.expectancy_R}R</b> <span className="dim">/ trejd (uczciwa miara edge — niezależna od szerokości stopa)</span></p>
      )}
      {d.total_closes < 10 ? (
        <p className="cr-foot-note" style={{ padding: "6px 2px 0" }}>Za mało zamkniętych trejdów od startu obecnej strategii ({d.total_closes}) na wiarygodny trend — zbieramy dalej.</p>
      ) : (
        <>
          <div className="cr-learncohorts">
            {d.cohorts.map((c, i) => (
              <div key={i} className={`cr-cohort ${c.expectancy_pct >= 0 ? "up" : "down"}`} title={`${c.from ?? ""} → ${c.to ?? ""} · ${c.n} trejdów`}>
                <span className="v">{c.expectancy_pct >= 0 ? "+" : ""}{c.expectancy_pct}%</span>
                <span className="s">{c.win_rate.toFixed(0)}% traf · {c.n}{c.expectancy_R != null ? ` · ${c.expectancy_R >= 0 ? "+" : ""}${c.expectancy_R}R` : ""}</span>
              </div>
            ))}
          </div>
          {d.attribution.length > 0 && (
            <div className="cr-grid c2" style={{ marginTop: 10 }}>
              <div className="cr-metric" style={{ alignItems: "flex-start" }}>
                <span className="k">Najlepszy edge (cecha → śr.%)</span>
                {attrTop.map((a, i) => <span key={i} className="s" style={{ color: a.avg_pct >= 0 ? "var(--cr-up)" : "var(--cr-down)" }}>{a.feature}={a.value}: {a.avg_pct >= 0 ? "+" : ""}{a.avg_pct}% ({a.win_rate.toFixed(0)}%/{a.n})</span>)}
              </div>
              <div className="cr-metric" style={{ alignItems: "flex-start" }}>
                <span className="k">Najgorszy (krwawi)</span>
                {attrBot.map((a, i) => <span key={i} className="s" style={{ color: a.avg_pct >= 0 ? "var(--cr-up)" : "var(--cr-down)" }}>{a.feature}={a.value}: {a.avg_pct >= 0 ? "+" : ""}{a.avg_pct}% ({a.win_rate.toFixed(0)}%/{a.n})</span>)}
              </div>
            </div>
          )}
        </>
      )}
      {d.oos && (
        <div className="cr-foot-note" style={{ padding: "8px 2px 0", borderTop: "1px solid var(--cr-line)", marginTop: 8 }}>
          {d.oos.status === "insufficient_data" ? (
            <span className="dim">Walidacja OOS (anty-overfit): za mało zamknięć ({d.oos.total_closes}/{d.oos.min_total ?? 20}) — czekamy na dane, nie udajemy wiedzy.</span>
          ) : (
            <span>
              <b>Walidacja OOS:</b>{" "}
              {d.oos.holds
                ? <span style={{ color: "var(--cr-up)" }}>✅ edge z próby treningowej UTRZYMAŁ się na nieoglądanych danych</span>
                : <span style={{ color: "var(--cr-down)" }}>⚠️ edge NIE utrzymał się OOS — to było dopasowanie do szumu</span>}
              {" "}<span className="dim">(train {d.oos.train_n} / test {d.oos.test_n}; OOS edge {d.oos.oos_edge_avg_pct ?? "—"}% vs baza {d.oos.oos_baseline_avg_pct ?? "—"}%{d.oos.edge_buckets && d.oos.edge_buckets.length ? ` · ${d.oos.edge_buckets.join(", ")}` : ""})</span>
            </span>
          )}
          {d.total_closes > 0 && (
            <> · <a href={withShare("/api/learning/export?fmt=csv")} target="_blank" rel="noreferrer">eksport CSV</a></>
          )}
        </div>
      )}
      {mi && mi.proposed_change && (
        <div className="cr-insight">
          <div className="cr-insight-h">🤖 Meta-uczeń LLM <span className="dim">(propozycja — nie wdrożona)</span>{mi.confidence != null && <span className="dim"> · pewność {Math.round((mi.confidence) * 100)}%</span>}</div>
          {mi.working && <div><b>Działa:</b> {mi.working}</div>}
          {mi.bleeding && <div><b>Krwawi:</b> {mi.bleeding}</div>}
          <div><b>Proponuje:</b> {mi.proposed_change}</div>
          {mi.rationale && <div className="dim">{mi.rationale}</div>}
        </div>
      )}
    </div>
  );
}

// R14: shadow — czy Claude (LLM) bije samą mechanikę na tych samych danych.
// Najważniejszy test edge; dopóki LLM nie bije mechaniki, zostaje wyłączony.
function ShadowPanel({ status }: { status: StatusResponse }) {
  const venue = status.crypto_enabled ? "crypto" : "alpaca";
  const [d, setD] = useState<import("../api/client").ClaudeEdge | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  async function load() {
    setBusy(true); setErr(false);
    try { setD(await api.claudeEdge(venue)); } catch { setErr(true); } finally { setBusy(false); }
  }
  const m = d?.mechanical_only, c = d?.with_claude;
  const enough = !!(m && c && m.closed_trades && c.closed_trades);
  const diff = enough ? (c!.win_rate_pct ?? 0) - (m!.win_rate_pct ?? 0) : 0;
  return (
    <div className="cr-panel">
      <div className="cr-ph"><h3>LLM vs sama mechanika — czy Claude dokłada edge?</h3><span className="note">retrospektywny shadow · pomiar, nie handel</span></div>
      <p className="cr-foot-note" style={{ padding: "0 2px 8px" }}>Najważniejszy test (R14): czy decyzje Claude biją to, co zrobiłaby sama mechaniczna bramka na tych samych danych. Dopóki nie bije — LLM zostaje wyłączony.</p>
      {!d && <button className="cr-btn block" disabled={busy} onClick={load}>{busy ? "Liczę…" : "▶ Policz shadow (Claude vs mechanika)"}</button>}
      {err && <p className="cr-foot-note" style={{ color: "var(--cr-down)" }}>Nie udało się policzyć.</p>}
      {d && (
        <>
          <div className="cr-grid c2">
            <div className="cr-metric"><span className="k">Sama mechanika</span><span className="v">{m?.win_rate_pct ?? "—"}%</span><span className="s">{m?.closed_trades ?? 0} zamknięć · śr. {m?.avg_return_pct ?? "—"}%/trejd</span></div>
            <div className="cr-metric"><span className="k">Z Claude (historia)</span><span className="v">{c?.win_rate_pct ?? "—"}%</span><span className="s">{c?.closed_trades ?? 0} zamknięć</span></div>
          </div>
          {enough
            ? <p className="cr-foot-note" style={{ marginTop: 8, color: diff > 2 ? "var(--cr-up)" : diff < -2 ? "var(--cr-down)" : undefined }}>
                {diff > 2 ? `✓ Claude bije mechanikę o ${diff.toFixed(1)}pp trafności` : diff < -2 ? `✗ Claude GORSZY od mechaniki o ${Math.abs(diff).toFixed(1)}pp — LLM słusznie wyłączony` : "≈ Claude ~na równi z mechaniką — LLM nie dokłada edge"}
              </p>
            : <p className="cr-foot-note" style={{ marginTop: 8 }}>Za mało zamknięć na werdykt ({c?.closed_trades ?? 0} z Claude, {m?.closed_trades ?? 0} mechanika).</p>}
        </>
      )}
    </div>
  );
}

function LlmShadowPanel() {
  const [d, setD] = useState<import("../api/client").LlmShadowResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  async function load() {
    setBusy(true); setErr(false);
    try { setD(await api.llmShadow()); } catch { setErr(true); } finally { setBusy(false); }
  }
  return (
    <div className="cr-panel">
      <div className="cr-ph"><h3>Claude-shadow — czy warto kiedyś włączyć LLM?</h3><span className="note">log-only · zero handlu</span></div>
      <p className="cr-foot-note" style={{ padding: "0 2px 8px" }}>Materiał dowodowy go/no-go: Claude analizuje żywe dane i jego rekomendacja jest LOGOWANA (nie wykonywana). Oceniamy, czy jego BUY-e wyprzedzają jego HOLD-y na zwrocie forward. Dopóki nie wyprzedzają — LLM zostaje off.</p>
      {!d && <button className="cr-btn block" disabled={busy} onClick={load}>{busy ? "Liczę…" : "▶ Pokaż raport Claude-shadow"}</button>}
      {err && <p className="cr-foot-note" style={{ color: "var(--cr-down)" }}>Nie udało się policzyć.</p>}
      {d && (
        <>
          {!d.enabled && d.total_recs === 0 ? (
            <p className="cr-foot-note">Tryb <b>wyłączony</b> (brak zebranych rekomendacji). Włącz <code>crypto_llm_shadow_enabled</code>, żeby zacząć zbierać materiał — bez ryzyka, nic nie handluje.</p>
          ) : d.status === "insufficient_data" ? (
            <p className="cr-foot-note">Zbieramy dane: {d.scored_buys} ocenionych BUY-ów (próg {d.min_scored ?? 5}), {d.total_recs} rekomendacji łącznie. Werdykt dopiero przy większej próbie.</p>
          ) : (
            <>
              <div className="cr-grid c2">
                <div className="cr-metric"><span className="k">Claude BUY → zwrot forward</span><span className="v">{d.buy_avg_fwd_pct ?? "—"}%</span><span className="s">{d.scored_buys} ocenionych · traf. {d.buy_win_rate ?? "—"}%</span></div>
                <div className="cr-metric"><span className="k">Claude HOLD → zwrot forward</span><span className="v">{d.hold_avg_fwd_pct ?? "—"}%</span><span className="s">{d.scored_holds} ocenionych (baza)</span></div>
              </div>
              <p className="cr-foot-note" style={{ marginTop: 8, color: d.buy_beats_hold ? "var(--cr-up)" : "var(--cr-down)" }}>
                {d.buy_beats_hold
                  ? "✓ BUY-e Claude wyprzedzają jego HOLD-y — jest sygnał, warto rozważyć włączenie LLM"
                  : "✗ BUY-e Claude NIE wyprzedzają HOLD-ów — brak dowodu na przewagę, LLM słusznie off"}
                <span className="dim"> (horyzont {d.horizon_hours}h)</span>
              </p>
            </>
          )}
        </>
      )}
    </div>
  );
}

export function Brain({ status, decisions }: { status: StatusResponse; decisions: Decision[] }) {
  const [k, setK] = useState<KnowledgeResponse | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let alive = true;
    api.knowledge().then((r) => alive && setK(r)).catch(() => alive && setErr(true));
    return () => { alive = false; };
  }, []);
  const groups = useMemo(() => (k ? groupByDomain(k.playbook) : []), [k]);
  const struct = useMemo(() => latestStructure(decisions), [decisions]);
  const regime = status.market_regime;
  const regimeChip = !regime ? { cls: "neu", t: "brak danych" }
    : regime.regime === "risk_on" ? { cls: "on", t: "sprzyja (risk-on)" }
    : regime.regime === "risk_off" ? { cls: "off", t: "ostrożnie (risk-off)" }
    : { cls: "neu", t: "neutralnie" };
  const fng = struct?.fear_greed;
  const fngCls = fng == null ? "" : fng >= 75 ? "warn" : fng <= 25 ? "up" : "";
  const funding = struct?.btc_funding_rate_pct;
  const fundingCls = funding == null ? "" : funding >= 0.08 ? "warn" : funding < 0 ? "up" : "";

  return (
    <div className="cr-screen">
      <div className="cr-screen-head"><h2>Mózg</h2><span className="sub">co bot wie, widzi i czego się uczy — pełna transparentność</span></div>

      <LearningPanel />

      <ShadowPanel status={status} />

      <div className="cr-panel">
        <div className="cr-ph"><h3>Puls rynku — to samo, co widzi bot</h3><span className={`cr-chip ${regimeChip.cls}`}>reżim: {regimeChip.t}</span></div>
        <div className="cr-pulse-grid">
          <div className="cr-pulse"><span className="k">Fear &amp; Greed</span><span className={`v ${fngCls}`}>{fng == null ? "—" : fng}</span><span className="s">{struct?.fear_greed_label ?? "indeks nastrojów"}</span></div>
          <div className="cr-pulse"><span className="k">Funding BTC</span><span className={`v ${fundingCls}`}>{funding == null ? "—" : `${funding > 0 ? "+" : ""}${funding}%`}</span><span className="s">{funding == null ? "perp" : funding >= 0 ? "longi płacą (tłum long)" : "shorty płacą"}</span></div>
          <div className="cr-pulse"><span className="k">Open Interest 24h</span><span className={`v ${(struct?.btc_open_interest_change_24h_pct ?? 0) >= 0 ? "up" : "down"}`}>{struct?.btc_open_interest_change_24h_pct == null ? "—" : `${struct.btc_open_interest_change_24h_pct > 0 ? "+" : ""}${struct.btc_open_interest_change_24h_pct}%`}</span><span className="s">zmiana pozycji</span></div>
          <div className="cr-pulse"><span className="k">Long/Short</span><span className="v">{struct?.btc_long_short_ratio == null ? "—" : struct.btc_long_short_ratio}</span><span className="s">{struct?.btc_long_short_ratio == null ? "ratio" : struct.btc_long_short_ratio > 1 ? "więcej longów" : "więcej shortów"}</span></div>
        </div>
        {!struct && <p className="cr-fuel-note" style={{ marginTop: 10 }}>Struktura rynku krypto pojawi się przy najbliższym cyklu silnika (funding/OI/long-short/F&amp;G z rynku perpetualów).</p>}
      </div>

      <p className="cr-intro">
        Pamięć decyzyjna silnika: zasady destylowane z praktyki + twarde lekcje, pisane pod dane,
        które model realnie dostaje — cena i wskaźniki, <b>funding</b>, <b>open interest</b>, <b>long/short</b> i <b>Fear&amp;Greed</b>.
        Krypto gra teraz <b>mechanicznie (bez LLM)</b>, więc wiedza się <b>gromadzi</b> i czeka na włączenie Sonneta — który wystartuje <b>z tym wszystkim</b>, nie na zimno.
      </p>

      {err && <p className="cr-empty">Nie udało się pobrać wiedzy — odśwież.</p>}
      {!k && !err && <p className="cr-empty">Ładuję wiedzę…</p>}

      {k && (
        <>
          <div className="cr-panel">
            <div className="cr-ph"><h3>📘 Playbook</h3><span className="note">{k.playbook.length} zasad · {groups.length} domen · {k.llm_active ? "LLM to czyta" : "zbieram (LLM off)"}</span></div>
            {groups.map((g) => (
              <div key={g.domain} className="cr-domain">
                <div className="cr-dh"><span className="ico">{DOMAIN_ICON[g.domain] ?? "•"}</span><span className="nm">{g.domain}</span><span className="ct">{g.items.length}</span></div>
                <ul className="cr-rules">{g.items.map((r, i) => <li key={i}>{r}</li>)}</ul>
              </div>
            ))}
          </div>

          <div className="cr-panel">
            <div className="cr-ph"><h3>🧠 Lekcje z własnego handlu</h3><span className="note">{k.lessons.length}{k.lessons_updated ? ` · ${k.lessons_updated}` : ""}</span></div>
            {k.lessons.length > 0 ? (
              <ul className="cr-rules lessons">{k.lessons.map((l, i) => <li key={i}>{l}</li>)}</ul>
            ) : <p className="cr-empty">Bot dopiero zbiera własne lekcje — wróć za kilka dni handlu.</p>}
          </div>
        </>
      )}
    </div>
  );
}
