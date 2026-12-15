# Audyt GielDarek — 2026-12-15T10:44:24Z

**Wdrożenie:** kod 65410c0 (zbud. 2026-12-13T20:49Z) · duże zakłady (conviction): true · sufit ryzyka 6.0%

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
- 79× — Limit nowych wejść na dziś osiągnięty (5) — nowe BUY wstrzymane do jutra (anty-churn)
- 30× — Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 5× — brak powodu

**Ostatnie 20 decyzji:**
- 2026-12-13T23:50:07.950521 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T23:34:57.658657 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T23:19:57.732865 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T23:05:08.092925 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T22:49:57.565399 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T22:34:57.946908 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T22:20:07.789544 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T22:04:57.319464 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T21:50:08.751918 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T21:34:57.719083 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T21:19:57.942234 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T21:05:09.812421 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T20:49:14.526254 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T20:34:03.594102 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T20:19:03.990098 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T20:04:03.624746 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T19:49:03.631526 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T19:34:14.349892 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T19:19:03.302908 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
- 2026-12-13T19:04:03.659579 — HOLD conf=0.0 trig=news_event ⛔ Dzienny limit strat przekroczony: -99.8% (limit 30.0%)
