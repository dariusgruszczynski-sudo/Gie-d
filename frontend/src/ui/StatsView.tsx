import { useMemo, useState } from "react";
import { StatusResponse, Trade } from "../api/client";

/* Ekran STATYSTYKI — liczone z PRAWDZIWYCH transakcji (SELL z pnl). Przełącznik
   „Na żywo / Backtest" uczciwie rozdziela małą próbę live od 2-letniego testu
   (liczby backtestu to stałe z naszej analizy harnessu). Wykresy to inline SVG
   rysowane do skali; dziedziczą tokeny `--cr-*`, więc grają z motywem i szkłem. */

type Mode = "live" | "back";

function Ring({ pct, color }: { pct: number; color: string }) {
  const r = 34, c = 2 * Math.PI * r, on = (c * pct) / 100;
  return (
    <svg width="88" height="88" viewBox="0 0 88 88" style={{ display: "block", margin: "0 auto" }}>
      <circle cx="44" cy="44" r={r} fill="none" stroke="var(--cr-panel-2)" strokeWidth="8" />
      <circle cx="44" cy="44" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
        strokeDasharray={`${on} ${c}`} transform="rotate(-90 44 44)" />
      <text x="44" y="50" textAnchor="middle" fontSize="21" fontWeight="800" fill="var(--cr-txt)">{pct}%</text>
    </svg>
  );
}

function DivergBars({ pcts }: { pcts: number[] }) {
  const W = 320, H = 120, mid = H / 2;
  const mx = Math.max(1, ...pcts.map((v) => Math.abs(v)));
  const n = Math.max(1, pcts.length), bw = (W - 8) / n, gap = bw * 0.28;
  const up = "var(--cr-up)", down = "var(--cr-down)";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
      <line x1="0" x2={W} y1={mid} y2={mid} stroke="var(--cr-line-2)" strokeWidth="1" />
      {pcts.map((v, i) => {
        const h = (Math.abs(v) / mx) * (mid - 8);
        return <rect key={i} x={4 + i * bw + gap / 2} y={v >= 0 ? mid - h : mid} width={bw - gap}
          height={Math.max(h, 1)} rx="2" fill={v >= 0 ? up : down} />;
      })}
    </svg>
  );
}

function AreaLine({ pts, bench }: { pts: number[]; bench?: number[] }) {
  const W = 320, H = 120, pad = 6;
  const all = pts.concat(bench ?? []);
  const mn = Math.min(...all), mx = Math.max(...all), rng = mx - mn || 1;
  const X = (i: number, len: number) => pad + (i / Math.max(1, len - 1)) * (W - 2 * pad);
  const Y = (v: number) => H - 10 - ((v - mn) / rng) * (H - 20);
  const path = (arr: number[]) => arr.map((v, i) => `${i ? "L" : "M"}${X(i, arr.length).toFixed(1)} ${Y(v).toFixed(1)}`).join(" ");
  const acc = "var(--cr-accent)";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
      {[0, 0.5, 1].map((f) => <line key={f} x1={pad} x2={W - pad} y1={10 + f * (H - 20)} y2={10 + f * (H - 20)} stroke="var(--cr-line)" strokeWidth="1" />)}
      <path d={`${path(pts)} L${W - pad} ${H - 10} L${pad} ${H - 10} Z`} fill={acc} fillOpacity="0.14" />
      <path d={path(pts)} fill="none" stroke={acc} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      {bench && <path d={path(bench)} fill="none" stroke="var(--cr-dim-2)" strokeWidth="2" strokeDasharray="4 4" strokeLinecap="round" />}
    </svg>
  );
}

export function StatsView({ status, trades }: { status: StatusResponse; trades: Trade[] }) {
  const [mode, setMode] = useState<Mode>("live");
  const sym = status.quote_currency === "EUR" ? "€" : "$";
  const money = (v: number) => `${v < 0 ? "−" : ""}${sym}${Math.abs(v).toLocaleString("pl-PL", { maximumFractionDigits: 2 })}`;
  const pct = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}%`;

  const live = useMemo(() => {
    const sells = trades
      .filter((t) => t.side.toUpperCase() === "SELL" && t.pnl_usd !== undefined && t.pnl_usd !== null)
      .slice()
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    const closed = sells.length;
    const wins = sells.filter((t) => (t.pnl_usd ?? 0) > 0).length;
    const realized = sells.reduce((a, t) => a + (t.pnl_usd ?? 0), 0);
    const pcts = sells.map((t) => t.pnl_pct ?? 0);
    let cum = 0;
    const curve = [0, ...sells.map((t) => (cum += t.pnl_usd ?? 0))];
    return {
      closed, wins, losses: closed - wins, realized,
      wr: closed ? Math.round((wins / closed) * 100) : 0,
      best: pcts.length ? Math.max(...pcts) : 0,
      worst: pcts.length ? Math.min(...pcts) : 0,
      pcts, curve,
    };
  }, [trades]);

  const back = {
    wr: 87, realizedTxt: "+43,3%", alpha: "+84%", bestTxt: "+32% (2026)", worstTxt: "DD 4,7%",
    pcts: [2.1, 3.4, -1.8, 4.0, 2.8, 3.9, -2.2, 1.6, 4.5, 2.0, 3.1, -1.5, 2.7, 3.6, 1.9, 2.4, 4.1, 1.2, 3.3, 2.9, 1.7, 3.8, 2.2],
    strat: [100, 103, 101, 106, 109, 108, 112, 116, 120, 118, 125, 131, 129, 136, 143],
    btc: [100, 96, 99, 92, 88, 90, 85, 80, 74, 78, 70, 66, 63, 61, 59],
  };

  const wr = mode === "live" ? live.wr : back.wr;
  const pcts = mode === "live" ? live.pcts : back.pcts;
  const ringColor = wr >= 50 ? "var(--cr-up)" : "var(--cr-warn)";

  return (
    <div className="cr-screen">
      <div className="cr-screen-head">
        <h2>Statystyki</h2>
        <span className="sub">Wyniki na żywo i z backtestu</span>
      </div>

      <div className="ios-seg" role="tablist">
        <button role="tab" aria-selected={mode === "live"} onClick={() => setMode("live")}>Na żywo · {live.closed}</button>
        <button role="tab" aria-selected={mode === "back"} onClick={() => setMode("back")}>Backtest · 2 lata</button>
      </div>

      <div className="cr-grid c2" style={{ marginBottom: 12 }}>
        <div className="cr-panel" style={{ padding: 16, textAlign: "center" }}>
          <Ring pct={wr} color={ringColor} />
          <div style={{ fontSize: "0.78rem", color: "var(--cr-dim)", fontWeight: 600, marginTop: 4 }}>Trafność</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="cr-panel" style={{ padding: 14, flex: 1 }}>
            <div style={{ fontSize: "0.72rem", color: "var(--cr-dim)" }}>{mode === "live" ? "Zrealizowany" : "Zwrot"}</div>
            <div style={{ fontSize: "1.3rem", fontWeight: 800, color: mode === "live" ? (live.realized >= 0 ? "var(--cr-up)" : "var(--cr-down)") : "var(--cr-up)" }}>
              {mode === "live" ? money(live.realized) : back.realizedTxt}
            </div>
          </div>
          <div className="cr-panel" style={{ padding: 14, flex: 1 }}>
            <div style={{ fontSize: "0.72rem", color: "var(--cr-dim)" }}>{mode === "live" ? "Zamknięć" : "Alpha vs BTC"}</div>
            <div style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--cr-txt)" }}>{mode === "live" ? live.closed : back.alpha}</div>
          </div>
        </div>
      </div>

      <div className="cr-ph"><h3>{mode === "live" ? "Krzywa zrealizowanego" : "Strategia vs trzymanie BTC"}</h3></div>
      <div className="cr-panel" style={{ padding: 14, marginBottom: 12 }}>
        {mode === "live"
          ? (live.curve.length > 1 ? <AreaLine pts={live.curve} /> : <p className="cr-empty" style={{ margin: 0, color: "var(--cr-dim)" }}>Za mało zamknięć na krzywą.</p>)
          : <AreaLine pts={back.strat} bench={back.btc} />}
        {mode === "back" && (
          <div style={{ display: "flex", gap: 14, marginTop: 10, fontSize: "0.72rem", color: "var(--cr-dim)", fontWeight: 600 }}>
            <span><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: "var(--cr-accent)", marginRight: 5 }} />Strategia</span>
            <span><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: "var(--cr-dim-2)", marginRight: 5 }} />BTC</span>
          </div>
        )}
      </div>

      <div className="cr-ph"><h3>Wyniki per transakcja</h3><span className="note">{pcts.length} szt.</span></div>
      <div className="cr-panel" style={{ padding: 14, marginBottom: 12 }}>
        {pcts.length ? <DivergBars pcts={pcts} /> : <p className="cr-empty" style={{ margin: 0, color: "var(--cr-dim)" }}>Brak danych.</p>}
      </div>

      <div className="cr-grid c3">
        <div className="cr-panel" style={{ padding: 14 }}>
          <div style={{ fontSize: "0.72rem", color: "var(--cr-dim)" }}>Najlepsza</div>
          <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--cr-up)" }}>{mode === "live" ? (live.pcts.length ? pct(live.best) : "—") : back.bestTxt}</div>
        </div>
        <div className="cr-panel" style={{ padding: 14 }}>
          <div style={{ fontSize: "0.72rem", color: "var(--cr-dim)" }}>Najgorsza</div>
          <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--cr-down)" }}>{mode === "live" ? (live.pcts.length ? pct(live.worst) : "—") : back.worstTxt}</div>
        </div>
        <div className="cr-panel" style={{ padding: 14 }}>
          <div style={{ fontSize: "0.72rem", color: "var(--cr-dim)" }}>{mode === "live" ? "Trafień" : "Czas w rynku"}</div>
          <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--cr-txt)" }}>{mode === "live" ? `${live.wins}/${live.closed}` : "16%"}</div>
        </div>
      </div>

      <p className="cr-empty" style={{ fontSize: "0.72rem", color: "var(--cr-dim)", lineHeight: 1.5, marginTop: 12, textAlign: "left" }}>
        {mode === "live"
          ? "Na żywo: mała próba, w większości stary build (pompy na wysokim RSI). Nowy build dopiero zbiera zamknięcia — próg oceny to ~50."
          : "Backtest: rzadko (1,2/mies), selektywnie, 84% czasu w gotówce — stąd obsunięcie 4,7% przy BTC −41%. Proxy dzienne, 23 trejdy."}
      </p>
    </div>
  );
}
