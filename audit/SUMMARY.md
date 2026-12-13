# Audyt GielDarek — 2026-12-13T20:40:14Z

**Wdrożenie:** kod 50b98d5 (zbud. 2026-12-06T20:48Z) · duże zakłady (conviction): true · sufit ryzyka 6.0%

**Od zmiany strategii (tylko akcje):** 0 zamknięć · trafność —% · zrealizowany $0.0
**7 dni:** 0 zamknięć · —% · $0.0   |   **30 dni:** 0 · —% · $0.0
**Edge:** śr. wygrana +$— vs strata $— → na transakcję $— (payoff —×)
**Trzymanie:** zyski ~— dni · straty ~— dni

## Wnioski
- (neu) Za mało zamkniętych transakcji (0) na mocne wnioski — bot dopiero zbiera próbkę.
- (neu) Limit wejść bywa osiągany (5 dni) — podniesienie może dołożyć wejść.
- (neu) Najczęstszy powód pominięcia wejścia: „Limit nowych wejść na dziś osiągnięty (5) — nowe BUY wstrzymane do jutra (anty-churn)” (105× z ostatnich 300 decyzji).

## Przecieki per symbol (najgorsze)

## Wejścia vs limit
- cap 0/dzień · max w dniu 5 · dni z limitem 5 · hamuje: true

## Opus-kontroler (co REALNIE zmienił)
- włączony: false · ostatni przebieg: 2026-09-11 · baza wiedzy: 29 wpisów
- nadpisania knobów: BRAK (Opus nic nie zmienił od domyślnych)
- próg pewności — baza (env): 0.6 · progresja +0.03/pozycję do sufitu 0.9

## Dziennik decyzji — dlaczego (NIE) handluje
- ostatnie 120 decyzji · wykonanych: 6 · odrzuconych: 114

**Najczęstsze powody odrzucenia (top):**
- 92× — Limit nowych wejść na dziś osiągnięty (5) — nowe BUY wstrzymane do jutra (anty-churn)
- 17× — Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 5× — brak powodu

**Ostatnie 20 decyzji:**
- 2026-12-13T20:34:03.594102 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T20:19:03.990098 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T20:04:03.624746 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T19:49:03.631526 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T19:34:14.349892 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T19:19:03.302908 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T19:04:03.659579 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T18:49:13.598491 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T18:34:03.279090 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T18:19:03.518543 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T18:04:14.643741 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T17:49:03.315081 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T17:34:14.886500 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T17:19:03.447133 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T17:04:03.709471 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T16:49:14.674849 — HOLD conf=0.0 trig=price_move ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T16:34:03.821495 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-05T19:18:49.852321 — HOLD conf=0.7 trig=manual ⛔ ?
- 2026-11-30T21:17:57.211908 — HOLD conf=0.0 trig=manual ⛔ ?
- 2026-11-29T21:13:12.465184 — HOLD conf=0.65 trig=manual ⛔ ?
