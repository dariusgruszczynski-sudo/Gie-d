import { useMemo, useState } from "react";
import { StatusResponse, Trade } from "../api/client";

/* Ekran STATYSTYKI — gęsty, bogaty w dane, liczony z PRAWDZIWYCH transakcji
   (SELL z pnl) i ze statusu. Przełącznik „Na żywo / Backtest" rozdziela małą próbę
   live od 2-letniego testu (liczby backtestu = stałe z analizy harnessu). Wykresy
   to inline SVG do skali; wszystko na tokenach `--cr-*`, więc gra z motywem/szkłem. */

type Mode = "live" | "back";
const base = (s: string) => s.split("/")[0];

function Ring({ pct, color, label }: { pct: number; color: string; label: string }) {
  const r = 30, c = 2 * Math.PI * r, on = (c * Math.max(0, Math.min(100, pct))) / 100;
  return (
    <div style={{ textAlign: "center" }}>
      <svg width="78" height="78" viewBox="0 0 78 78" style={{ display: "block", margin: "0 auto" }}>
        <circle cx="39" cy="39" r={r} fill="none" stroke="var(--cr-panel-2)" strokeWidth="7" />
        <circle cx="39" cy="39" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round"
          strokeDasharray={`${on} ${c}`} transform="rotate(-90 39 39)" />
        <text x="39" y="45" textAnchor="middle" fontSize="19" fontWeight="800" fill="var(--cr-txt)">{pct}%</text>
      </svg>
      <div style={{ fontSize: "0.72rem", color: "var(--cr-dim)", fontWeight: 600, marginTop: 4 }}>{label}</div>
    </div>
  );
}

function DivergBars({ pcts }: { pcts: number[] }) {
  const W = 320, H = 110, mid = H / 2;
  const mx = Math.max(1, ...pcts.map((v) => Math.abs(v)));
  const n = Math.max(1, pcts.length), bw = (W - 8) / n, gap = bw * 0.28;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
      <line x1="0" x2={W} y1={mid} y2={mid} stroke="var(--cr-line-2)" strokeWidth="1" />
      {pcts.map((v, i) => {
        const h = (Math.abs(v) / mx) * (mid - 6);
        return <rect key={i} x={4 + i * bw + gap / 2} y={v >= 0 ? mid - h : mid} width={Math.max(bw - gap, 1)}
          height={Math.max(h, 1)} rx="2" fill={v >= 0 ? "var(--cr-up)" : "var(--cr-down)"} />;
      })}
    </svg>
  );
}

function AreaLine({ pts, bench }: { pts: number[]; bench?: number[] }) {
  const W = 320, H = 118, pad = 6;
  const all = pts.concat(bench ?? []);
  const mn = Math.min(...all), mx = Math.max(...all), rng = mx - mn || 1;
  const X = (i: number, len: number) => pad + (i / Math.max(1, len - 1)) * (W - 2 * pad);
  const Y = (v: number) => H - 14 - ((v - mn) / rng) * (H - 26);
  const d = (arr: number[]) => arr.map((v, i) => `${i ? "L" : "M"}${X(i, arr.length).toFixed(1)} ${Y(v).toFixed(1)}`).join(" ");
  const acc = "var(--cr-accent)";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
      {[0, 0.5, 1].map((f) => <line key={f} x1={pad} x2={W - pad} y1={14 + f * (H - 28)} y2={14 + f * (H - 28)} stroke="var(--cr-line)" strokeWidth="1" />)}
      <path d={`${d(pts)} L${W - pad} ${H - 14} L${pad} ${H - 14} Z`} fill={acc} fillOpacity="0.14" />
      <path d={d(pts)} fill="none" stroke={acc} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      {bench && <path d={d(bench)} fill="none" stroke="var(--cr-dim-2)" strokeWidth="2" strokeDasharray="4 4" strokeLinecap="round" />}
      <text x={pad} y="11" fontSize="10" fontWeight="700" fill="var(--cr-dim)">{mx.toFixed(mx > 50 ? 0 : 2)}</text>
      <text x={pad} y={H - 2} fontSize="10" fontWeight="700" fill="var(--cr-dim)">{mn.toFixed(mn > 50 ? 0 : 2)}</text>
    </svg>
  );
}

function Row({ k, v, cls }: { k: string; v: string; cls?: string }) {
  return (
    <div className="ios-row">
      <span className="k">{k}</span>
      <span className={`v ${cls ?? ""}`}>{v}</span>
    </div>
  );
}

export function StatsView({ status, trades }: { status: StatusResponse; trades: Trade[] }) {
  const [mode, setMode] = useState<Mode>("live");
  const sym = status.quote_currency === "EUR" ? "€" : "$";
  const money = (v: number | null | undefined) =>
    v === null || v === undefined ? "—" : `${v < 0 ? "−" : ""}${sym}${Math.abs(v).toLocaleString("pl-PL", { maximumFractionDigits: 2 })}`;
  const pct = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}%`;

  const s = useMemo(() => {
    const sells = trades
      .filter((t) => t.side.toUpperCase() === "SELL" && t.pnl_usd !== undefined && t.pnl_usd !== null)
      .slice()
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    const closed = sells.length;
    const winsArr = sells.filter((t) => (t.pnl_usd ?? 0) > 0);
    const lossArr = sells.filter((t) => (t.pnl_usd ?? 0) < 0);
    const realized = sells.reduce((a, t) => a + (t.pnl_usd ?? 0), 0);
    const avgWin = winsArr.length ? winsArr.reduce((a, t) => a + (t.pnl_usd ?? 0), 0) / winsArr.length : 0;
    const avgLoss = lossArr.length ? lossArr.reduce((a, t) => a + (t.pnl_usd ?? 0), 0) / lossArr.length : 0;
    const lossSum = lossArr.reduce((a, t) => a + (t.pnl_usd ?? 0), 0);
    const pcts = sells.map((t) => t.pnl_pct ?? 0);
    const byPct = sells.slice().sort((a, b) => (b.pnl_pct ?? 0) - (a.pnl_pct ?? 0));
    const best = byPct[0], worst = byPct[byPct.length - 1];
    let cum = 0;
    const curve = [0, ...sells.map((t) => (cum += t.pnl_usd ?? 0))];
    const perSym = new Map<string, { pnl: number; n: number; w: number }>();
    for (const t of sells) {
      const b = base(t.symbol), cur = perSym.get(b) ?? { pnl: 0, n: 0, w: 0 };
      cur.pnl += t.pnl_usd ?? 0; cur.n += 1; if ((t.pnl_usd ?? 0) > 0) cur.w += 1;
      perSym.set(b, cur);
    }
    const symbols = [...perSym.entries()].map(([k, v]) => ({ k, ...v })).sort((a, b) => Math.abs(b.pnl) - Math.abs(a.pnl));
    return {
      closed, wins: winsArr.length, losses: lossArr.length, realized, avgWin, avgLoss, lossSum, pcts, best, worst, curve, symbols,
      wr: closed ? Math.round((winsArr.length / closed) * 100) : 0,
      payoff: avgLoss ? Math.abs(avgWin / avgLoss) : null,
      expectancy: closed ? realized / closed : 0,
      concentration: lossSum < 0 && worst ? Math.round((Math.abs(worst.pnl_usd ?? 0) / Math.abs(lossSum)) * 100) : null,
    };
  }, [trades]);

  const back = {
    wr: 87, zwrot: "+43,3%", alpha: "+84%", dd: "4,65%", exp: "+0,81 R", trades: 23, perMonth: "~1,2",
    inMarket: "16%", best: "+32% (2026)", worst: "DD 4,7%", beat: "2/2 lata",
    pcts: [2.1, 3.4, -1.8, 4.0, 2.8, 3.9, -2.2, 1.6, 4.5, 2.0, 3.1, -1.5, 2.7, 3.6, 1.9, 2.4, 4.1, 1.2, 3.3, 2.9, 1.7, 3.8, 2.2],
    strat: [100, 103, 101, 106, 109, 108, 112, 116, 120, 118, 125, 131, 129, 136, 143],
    btc: [100, 96, 99, 92, 88, 90, 85, 80, 74, 78, 70, 66, 63, 61, 59],
  };

  const equity = status.account?.total_value ?? null;
  const fees = status.crypto_fees?.total ?? null;
  const floor = status.peak_account_value ? status.peak_account_value * 0.82 : null;
  const alphaBtc = status.honesty?.alpha_pct_vs_btc;
  const daysIdle = status.honesty?.days_since_last_entry;
  const vsBtcTxt = status.honesty?.sample_sufficient && alphaBtc != null ? pct(alphaBtc) : "za mała próba";

  const wr = mode === "live" ? s.wr : back.wr;
  const pcts = mode === "live" ? s.pcts : back.pcts;
  const ringColor = wr >= 55 ? "var(--cr-up)" : wr >= 40 ? "var(--cr-warn)" : "var(--cr-down)";
  const realColor = mode === "live" ? (s.realized >= 0 ? "up" : "down") : "up";

  return (
    <div className="cr-screen">
      <div className="cr-screen-head">
        <h2>Statystyki</h2>
        <span className="sub">Wyniki na żywo i z backtestu</span>
      </div>

      <div className="ios-seg" role="tablist">
        <button role="tab" aria-selected={mode === "live"} onClick={() => setMode("live")}>Na żywo · {s.closed}</button>
        <button role="tab" aria-selected={mode === "back"} onClick={() => setMode("back")}>Backtest · 2 lata</button>
      </div>

      {/* Nagłówek: ring + 3 kluczowe liczby */}
      <div className="cr-panel ios-stat-hero">
        <Ring pct={wr} color={ringColor} label="Trafność" />
        <div className="ios-hero-nums">
          <div><span className="k">{mode === "live" ? "Zrealizowany" : "Zwrot 2 lata"}</span><span className={`v ${realColor}`}>{mode === "live" ? money(s.realized) : back.zwrot}</span></div>
          <div><span className="k">vs trzymanie BTC</span><span className="v">{mode === "live" ? vsBtcTxt : back.alpha + " alfa"}</span></div>
          <div><span className="k">{mode === "live" ? "Zamknięć" : "Transakcji"}</span><span className="v">{mode === "live" ? `${s.closed} · ${s.wins}W/${s.losses}L` : `${back.trades} · ${back.perMonth}/mc`}</span></div>
        </div>
      </div>

      {/* Gęsta lista metryk */}
      <div className="cr-ph"><h3>{mode === "live" ? "Statystyka na żywo" : "Statystyka backtestu"}</h3></div>
      <div className="cr-panel ios-rows">
        {mode === "live" ? (
          <>
            <Row k="Średni zysk" v={money(s.avgWin)} cls="up" />
            <Row k="Średnia strata" v={money(s.avgLoss)} cls="down" />
            <Row k="Payoff (zysk/strata)" v={s.payoff != null ? s.payoff.toFixed(2) + "×" : "—"} />
            <Row k="Expectancy / trejd" v={money(s.expectancy)} cls={s.expectancy >= 0 ? "up" : "down"} />
            <Row k="Najlepsza" v={s.best ? `${base(s.best.symbol)} ${pct(s.best.pnl_pct ?? 0)}` : "—"} cls="up" />
            <Row k="Najgorsza" v={s.worst ? `${base(s.worst.symbol)} ${pct(s.worst.pnl_pct ?? 0)}` : "—"} cls="down" />
            <Row k="Koncentracja straty" v={s.concentration != null ? `${s.concentration}% w 1 trejdzie` : "—"} />
            <Row k="Prowizje łącznie" v={money(fees)} />
            <Row k="Dni bez wejścia" v={daysIdle != null ? daysIdle.toFixed(1) : "—"} />
          </>
        ) : (
          <>
            <Row k="Max obsunięcie" v={back.dd} cls="up" />
            <Row k="Expectancy / trejd" v={back.exp} cls="up" />
            <Row k="Czas w rynku" v={back.inMarket} />
            <Row k="Najlepszy rok" v={back.best} cls="up" />
            <Row k="Najgorsze" v={back.worst} />
            <Row k="Bije trzymanie BTC" v={back.beat} cls="up" />
            <Row k="Transakcji / miesiąc" v={back.perMonth} />
          </>
        )}
      </div>

      {/* Konto */}
      {mode === "live" && (
        <>
          <div className="cr-ph"><h3>Konto</h3></div>
          <div className="cr-panel ios-rows">
            <Row k="Wartość konta" v={money(equity)} />
            <Row k="Szczyt konta" v={money(status.peak_account_value)} />
            <Row k="Podłoga (−18%)" v={money(floor)} />
            <Row k="Wpłaty łącznie" v={money(status.deposits_usd_lifetime ?? 0)} />
          </div>
        </>
      )}

      <div className="cr-ph"><h3>{mode === "live" ? "Krzywa zrealizowanego" : "Strategia vs BTC"}</h3><span className="note">{sym}</span></div>
      <div className="cr-panel" style={{ padding: 14 }}>
        {mode === "live"
          ? (s.curve.length > 1 ? <AreaLine pts={s.curve} /> : <p className="cr-empty" style={{ margin: 0, color: "var(--cr-dim)" }}>Za mało zamknięć na krzywą.</p>)
          : <AreaLine pts={back.strat} bench={back.btc} />}
        {mode === "back" && (
          <div className="legend" style={{ display: "flex", gap: 14, marginTop: 10, fontSize: "0.72rem", color: "var(--cr-dim)", fontWeight: 600 }}>
            <span><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: "var(--cr-accent)", marginRight: 5 }} />Strategia +43%</span>
            <span><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: "var(--cr-dim-2)", marginRight: 5 }} />BTC −41%</span>
          </div>
        )}
      </div>

      <div className="cr-ph" style={{ marginTop: 12 }}><h3>Wyniki per transakcja</h3><span className="note">{pcts.length} szt.</span></div>
      <div className="cr-panel" style={{ padding: 14 }}>
        {pcts.length ? <DivergBars pcts={pcts} /> : <p className="cr-empty" style={{ margin: 0, color: "var(--cr-dim)" }}>Brak danych.</p>}
      </div>

      {/* Per moneta (tylko live) */}
      {mode === "live" && s.symbols.length > 0 && (
        <>
          <div className="cr-ph" style={{ marginTop: 12 }}><h3>Wg monety</h3><span className="note">{s.symbols.length}</span></div>
          <div className="cr-panel ios-rows">
            {s.symbols.map((r) => {
              const mxAbs = Math.max(...s.symbols.map((x) => Math.abs(x.pnl)), 0.01);
              return (
                <div key={r.k} className="ios-symrow">
                  <span className="sym">{r.k}</span>
                  <span className="meta">{r.n} trejd · {r.w}W</span>
                  <div className="track"><div className="fill" style={{ width: `${(Math.abs(r.pnl) / mxAbs) * 100}%`, background: r.pnl >= 0 ? "var(--cr-up)" : "var(--cr-down)" }} /></div>
                  <span className="val" style={{ color: r.pnl >= 0 ? "var(--cr-up)" : "var(--cr-down)" }}>{money(r.pnl)}</span>
                </div>
              );
            })}
          </div>
        </>
      )}

      <p className="cr-empty" style={{ fontSize: "0.72rem", color: "var(--cr-dim)", lineHeight: 1.5, marginTop: 12, textAlign: "left" }}>
        {mode === "live"
          ? "Na żywo: mała próba, w większości stary build (pompy na wysokim RSI). Nowy build dopiero zbiera zamknięcia — próg oceny edge'u to ~50."
          : "Backtest: rzadko (1,2/mies), selektywnie, 84% czasu w gotówce — stąd obsunięcie 4,7% przy BTC −41%. Proxy dzienne, 23 trejdy; live musi to potwierdzić."}
      </p>
    </div>
  );
}
