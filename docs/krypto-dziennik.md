# GielDarek krypto (paper) — kryteria wejścia na żywo + dziennik nauki

Cel: zebrać **uczciwe dowody** na papierze (sztuczny kapitał, 24/7, silnik
mechaniczny bez LLM), żeby decyzja o **realnej gotówce** była z danych, nie z emocji.
Start paper: **2026-10-04**.

## Twarde kryteria GO-LIVE (wszystkie muszą być spełnione)

Wchodzimy na żywo **tylko** gdy po oknie obserwacji **ŁĄCZNIE**:

1. **Próbka wystarczająca:** ≥ **50 zamkniętych** transakcji krypto **i** ≥ **3 tygodnie** handlu.
2. **Bije „trzymanie BTC":** skumulowany zwrot % strategii **>** buy-and-hold BTC
   w tym samym oknie. (To jest krypto-odpowiednik „bicia indeksu" — najważniejsze.)
3. **Dodatni edge:** expectancy/transakcję **> 0** (po fee) **i** trafność **powyżej
   progu opłacalności** dla osiągniętego payoffu.
4. **Obsunięcie do zniesienia:** max drawdown ≤ **25%**.
5. **Nie z 1–2 strzałów:** wynik nie jest dźwignięty przez kilka transakcji
   (sprawdzamy koncentrację — tak jak przy akcjach QQQ/SMH niosły cały tydzień).
6. **Koszt AI ≈ $0** (mechaniczny silnik — potwierdzamy, że tak zostaje).

**Nawet gdy wszystko zielone — wchodzimy MAŁO:** start na żywo ~$200–300, nie całość.
Skalujemy dopiero, gdy żywe wyniki potwierdzą paper (patrz analiza progów z 2026-10-01).

## Czerwone flagi — NIE wchodzimy (choćby reszta kusiła)
- Poniżej „trzymania BTC" w oknie. · Ujemny expectancy. · Drawdown > 30%.
- Próbka < 50 transakcji / < 3 tyg. · Wynik trzyma się na 1–2 szczęśliwych trejdach.

## Jak mierzymy (źródło prawdy)
Dane **wprost z brancha `audit-snapshots`** (zrzut co godzinę): `trades.json`
(filtr: venue=crypto / para z „/"), liczone average-cost walk — trafność, realized,
expectancy; benchmark = zwrot BTC w oknie. Niezależne od wielkości konta (paper $100k
czy realne $1k — te same %).

---

## Dziennik wniosków (tydzień po tygodniu)

> Dopisywany co tydzień przez nadzór. Najnowszy na górze.

### Tydzień 10 — 2026-12-13 (equity spadło do ~€0 i HALT — najpewniej wypłata środków; czeka na potwierdzenie)
**Główny wniosek: konto wyzerowane i silnik w HALT — wszystko wskazuje na WYPŁATĘ kapitału przez właściciela (rozważał przejście z Krakena na OKI), nie na stratę. Czeka na potwierdzenie.**
- **Zmiana stanu (13.12):** equity **€209,32 → €0,32**, cała „gotówka" €0,32, **0 pozycji**, peak zresetowany do €0,32, `is_halted=True`. Rekoncyliacja **OK** (ledger i broker oba ~0 → środki realnie opuściły konto, to nie bug ani strata handlowa: realized nadal −€4,06, zero otwartych pozycji).
- **Interpretacja:** w tym tygodniu właściciel kilkukrotnie analizował porzucenie Krakena i przeniesienie oszczędzania na polskie OKI (plan DCA w globalne ETF-y + obligacje, horyzont emerytalny). Zerowy stan + HALT jest spójny z wyprowadzeniem €209 z Krakena. **Nie potwierdzone wprost — zapytałem.**
- **Realized / trafność / vs BTC:** bez zmian przez cały tydzień handlu — 17 zamknięć, realized −€4,06, zero nowych trejdów (ostatni fill 27.11, ~16 dni postoju przed zerowaniem). BTC/EUR odbił do ~€44,5k, ale wciąż −24% pod SMA50; reżim `RISK-OFF` do końca trzymał longi zablokowane — poprawnie.
- **Stan silnika:** HALT z powodu braku kapitału (zachowanie prawidłowe — bez środków nie ma czego handlować), nie awaria. Build `50b98d5` żyje.
- **Dostrojono: NIC.** Tydzień zdominowany analizą strategiczną poza botem (OKI): symulator DCA na realnych danych (globalny mix 70/20/10 mediana +11%/3lata, DD −9%; 100% polskie akcje mediana tylko +5% i 42% okien na stracie — GPW historycznie słaby rynek), oraz twarda matematyka FIRE (2000 zł/mies od zera przez 15 lat ≈ 500 tys. zł, ~15% celu „10k/mies do 50-tki" — wąskie gardło to rata oszczędzania, nie dobór ETF-a).
- **Otwarte wątki:** (1) potwierdzić wypłatę i czy wyłączyć ten trigger; (2) PAXG/TRX zwolnienie z reżimu — nieaktualne, jeśli bot wygaszony; (3) push `off`.

**Kryteria GO-LIVE:** bezprzedmiotowe przy zerowym koncie. Werdykt tygodnia: **bot najpewniej wygaszony decyzją właściciela (kapitał wyprowadzony) — nie strata. Downside zerowy (nie ma czego stracić). Czekam na potwierdzenie przed ewentualnym wyłączeniem nadzoru.**

### Tydzień 9 — 2026-12-06 (krach BTC przyspiesza; silnik słusznie w gotówce cały tydzień)
**Główny wniosek: bezczynność dalej uzasadniona — gotówka WYGRYWA krach, a nie tylko „stoi".**
- **Stan konta:** equity **€209,32**, cała gotówka, **0 pozycji**. Silnik żywy, nie-halt, rekoncyliacja OK, peak €209,39, podłoga ~€171. Build `b50165e` (deploy 03.12) żyje. `push_mode=off` — czeka aż właściciel włączy powiadomienia na iPhonie w STER.
- **Trafność / realized:** **bez zmian** — 17 zamknięć, realized **−€4,06**. **Zero nowych trejdów przez cały tydzień** (ostatni fill 27.11, postój ~8,5 dnia).
- **vs „trzymanie BTC":** gotówka **mocno bije** — BTC/EUR w tygodniu −21%/7d (do €43,3k, **−30,6% pod SMA50, −36,3%/30d**), dołek €39,9k 05.12. Każdy dzień ciszy = realnie oszczędzone pieniądze.
- **Koncentracja:** n/d (brak nowych trejdów).
- **Reżim / bramki:** `RISK-OFF` głębokie, wszystkie longi na altach słusznie zablokowane. Decyzje = same HOLD-gotówka, zero wejść „bez powodu", zero zaciętych wyjść. Silnik zdrowy.
- **Dostrojono w kodzie w tym tygodniu: NIC.** Tape risk-off, dowodu na „za ciasno" brak → zgodnie z barierami nie luzuję.
- **Analiza + ESKALACJA (dywersyfikacja poza krypto):** na pytanie właściciela „co kupić zamiast krypto, mniej zmiennego, 24/7" — zbadany **PAXG (złoto tokenizowane)**: korelacja z BTC 0,32, zmienność roczna 27% vs BTC 47%, DD-90d −15% vs −42%. Backtest 38 par/2 lata: dołożenie PAXG do koszyka **+17,7→+26,4% zwrotu, DD 11,8→9,9%, Calmar 0,73→1,27**; walk-forward pokazał, że złoto ratuje dokładnie jedyne stratne okno (−6,6%→+0,4%), nie szkodząc nigdzie. Na pytanie „co jeszcze zwolnić z reżimu" — z całego rynku EUR tylko **TRX** łączy niską korelację (0,33) z niską zmiennością (28%); reszta to albo wysoka beta BTC (0,5–0,86, musi zostać pod reżimem), albo dzikie pompy (vol 120–200%, niska korelacja = szum, nie przystań). Sleeve PAXG+TRX zwolniony z reżimu: +22%, DD 1,5% — **ale na 3–6 trejdach (100% traf. = brak kontrdowodu, nie dowód).** **Decyzja: NIE ruszam bramki reżimu.** Powód: (a) dowód za cienki na luzowanie najmocniejszego zabezpieczenia (+84% alfy), (b) luzowanie zasad bezpieczeństwa w środku krachu to zły moment, (c) gotówka i tak wygrywa. Rekomendacja oddana właścicielowi: ewentualny hedge złotem **ręcznie** (20–30% konta w PAXG przez STER), bota zostawić czysto na krypto; wyjątek reżimu PAXG+TRX na stół dopiero po większej próbie i gdy BTC wróci nad SMA50. **Czeka na decyzję właściciela.**

**Kryteria GO-LIVE — nadal NIE spełnione:** 17 < 50 zamknięć, vs-BTC niemierzalne (próbka), postój w bessie. Werdykt tygodnia: **bez zmian — i prawidłowo; w zjeździe BTC brak transakcji jest najlepszą transakcją. Downside pilnuje podłoga ~€171.**

**Dostrojenie 01.12 (zgoda właściciela „od razu grubiej"):** sizing krypto **30→50% max pozycja** (auto-deploy 25→45, ekspozycja 85→95). Dowód — backtest 18 par/2 lata: **+43→+56% zwrotu, DD 4,7→5,5%, Calmar 4,3→4,6**, trafność bez zmian (strategia tak selektywna, że nie przekoncentrowuje; te same 23 trejdy). Zatrzymane na 50%, NIE 75% (sweet spot Calmara 4,75), bo edge nieudowodniony na żywo + koncentracja na €209 (1 para przy 75% = −7% konta na jednym trejdzie). Do 75% dopiero po ~50 zamknięciach bijących BTC. **Dźwignia: odrzucona** (test „luz bramek" dał −55%/DD 67%; dźwignia dokłada likwidację, która przebija podłogę €172 — podłoga to blokada wejść, nie stop likwidacyjny). **Push:** dodano kontrolkę w STER (hook istniał, brakowało przycisku); wymaga kluczy VAPID na serwerze — w toku auto-generacja, żeby działał bez komend.

### Tydzień 8 — 2026-11-29 (STARY build się wypłukał; NOWY build = cisza, bo rynek leci w dół — poprawnie)
**Główny wniosek: strata to STARE zachowanie, a obecna bezczynność jest UZASADNIONA tapem, nie bugiem.**
- **Stan konta:** equity **€209,32** (w tym niezarejestrowana wpłata €100 — `deposits_usd_lifetime=0`, ale peak zahealował do €209, podłoga dynamiczna ~€171 działa). Wszystko w gotówce, **0 otwartych pozycji**. Silnik żywy, nie-halt, rekoncyliacja OK, build `2036d22`.
- **Trafność / realized:** **17 zamknięć, 5 zielonych / 12 czerwonych (29%), realized −€4,06** (≈ −2% kapitału). Fee łącznie €0,89.
- **vs „trzymanie BTC":** **n/d** (próbka niewystarczająca, `sample_sufficient=false`).
- **Koncentracja:** strata skupiona w stop/pompach — **PROS sam −€2,73 = 2/3 całej straty**; dokładka MOODENG/BLUR/VVV −7%/JUP −6,5%. Wszystko kupowane na **RSI 75-81 ("momentum")** i na illiquid pompach — czyli DOKŁADNIE to, co nowy build zabija.
- **Stary vs nowy build (przełom diagnozy):** przed fixem (25-26.11) silnik logował **108 intencji kupna/dobę**, hamowany tylko limitem 5 wejść/dzień. Po wdrożeniu `2036d22` (27.11 21:50Z): **0 intencji wejścia przez 3,3 dnia.** Fix drastycznie zadziałał.
- **Czy cisza = za ciasne bramki? NIE.** Żywy RSI-14 dla 40 par uniwersum (29.11): **veto >65 = 1 para**, strefa kupna 40-65 = 9 par, **słabe <40 (spadają) = 29/40**. Rynek alt w szerokim trendzie spadkowym (F&G 11, VIX 35,9, S&P −8,6%). Silnik **słusznie nie łapie spadających noży** — veto kontrariańskie prawie nic nie tnie, to konfluencja/trend odrzuca słabe pullbacki w down-tapie.
- **Dostrojono w tym tygodniu (oba 27.11, backtest-poparte):** profit-lock arm 3%→1% (traf. 76→83% w teście), filtr płynności skanera $200k→$50k (58 par +57% vs 27 par +42%). **Bez dalszego luzowania** — dowodu na „za ciasno" brak, a tape risk-off.
- **Luka obserwowalności (następny krok):** silnik NIE loguje, czemu kandydat odpada PRZED etapem decyzji (tylko uformowane BUY/SELL trafiają do `decisions.json`). Dlatego powód ciszy musiałem wywnioskować z żywego RSI, nie odczytać z audytu. Propozycja: dołożyć log zbiorczy odrzuceń per-bramka (bezpieczna zmiana obserwowalności, nie luzowanie zabezpieczeń).

**Kryteria GO-LIVE — nadal NIE spełnione:** 17 < 50 zamknięć, vs-BTC niemierzalne, wynik niesiony przez koncentrację strat. Werdykt tygodnia: **bez pogorszenia; fix trafił w to, co krwawiło; za mała próba po-fixowa, żeby orzec poprawę. Downside pilnuje podłoga ~€171.**

**Analiza strategiczna 29.11 (odpowiedź na 3 pomysły właściciela: bear-mode / szybkie liczne transakcje / Sonnet w rutynie).** Backtest harness, 18 płynnych par /EUR, ~2 lata, prowizja+poślizg:
- **Obecna konfiguracja: +43,3% przy BTC −40,7% = +84% alpha, trafność 87% (20W/3L), DD 4,65%, bije BTC 2/2 lata.** Ale kluczowe: **23 transakcje w 2 lata (~1,2/mies), 16% czasu w rynku.**
- **Edge = RZADKOŚĆ + SELEKCJA + gotówka, nie aktywność.** Ten sam rdzeń „bierz każdy sygnał" (1232 trejdy) = −2800% katastrofa. Cisza/bezczynność to NIE wada — to źródło alfy (omija zjazdy).
- **Bear-mode (mean-reversion odbić):** 478-486 sygnałów RSI<30 w bessie → średnia NET −0,5…−1,9% po prowizji, 47% traf; głęboki RSI<20 ma ślad odbicia (57%, mediana +1,6%) ale n=47 i średnia ujemna przez ogon −30%. **Odrzucone — łapanie noży, nie buduję.**
- **Szybkie liczne transakcje:** trzymanie 1d/2d/5d sygnału bull = −0,75/−0,9/−1,3% per trejd; więcej trejdów = więcej fee-drag. **Odrzucone — przeciwieństwo tego, co działa.**
- **Sonnet w rutynie:** koszt AI dotychczas $239 = 114% konta; rutyna 24/7 ≈ $30/mies ≈ 15% konta/mies. Mechanika już daje +84% alfa za $0. **Odrzucone — LLM tylko jako rzadkie weto, nigdy rutyna (zgodne z playbook #69).**
- **Responsywność zwrotu reżimu:** wejścia tuż po przebiciu SMA200 w górę, n=30, ~zero edge. Przyspieszanie wejść na zwrocie nie pomaga; selekcja już łapie właściwe trejdy. **Reżim nietknięty — to klejnot (DD 4,65% zamiast −40%).**
- **Cień:** dzienny proxy (nie live 1h), 1 okno, 23 trejdy = skromna próba; live dowód wymaga ~50 czystych zamknięć po fixie. Nic nie zmieniono — wszystkie 3 kierunki szłyby przeciw udowodnionemu edge'owi.

### Tydzień 7 — 2026-11-22 (PRZEŁOM: migracja na Kraken + WEJŚCIE NA ŻYWO €120 — paper zakończony decyzją właściciela)
**Największa zmiana całego dziennika: skończył się paper.** W tym tygodniu (1) pełna
migracja Alpaca→Kraken (spot EUR, realne monety, bez dźwigni/futures), (2) czysty
start konta €120, (3) **właściciel przełączył silnik na ŻYWĄ gotówkę** (`crypto_kraken_live=true`).
- **Tryb:** `mode=live`, `paper=false`, konto **€119,82** (gotówka €107,75 + krypto €12,07). Silnik żywy, nie zapauzowany.
- **Pierwsza transakcja na żywo:** **NIGHT/EUR** BUY €11,98 (~10% konta), wyzwalacz `news_event`, 13:41Z. Pozycja **otwarta**, **0 zamknięć**. Nieunrealizowane +€0,09 (+0,8%).
- **Trafność / realized / expectancy:** **n/d — 0 zamkniętych** transakcji. Zero dowodu edge.
- **vs „trzymanie BTC":** **n/d** (0 zamknięć, próbka niewystarczająca, benchmark BTC/EUR).
- **Koncentracja:** 1 pozycja = 100% zainwestowanego krypto (ale tylko ~10% konta; 90% w gotówce). Za wcześnie na wniosek.

**Kryteria GO-LIVE — stan formalny: NIE spełnione, a mimo to weszliśmy na żywo (świadoma decyzja właściciela).**
Kryterium 1 (≥50 zamknięć / ≥3 tyg nowej ery) — **0 zamknięć**. Kryteria 2–5 (bije BTC,
dodatni edge, drawdown, brak koncentracji) — **niemierzalne bez zamknięć**. To jest złamanie
reguły „wchodzimy dopiero po dowodzie", zapisane tu wprost zgodnie z zasadą dziennika.
Łagodzące: wejście **minimalne** (€120, dokładnie jak zakładał plan „start mało"), więc koszt
nauki na żywo jest ograniczony. Od teraz zbieramy dowód na ŻYWYCH danych zamiast paper.

**Zdarzenie infrastrukturalne (naprawione w tym tygodniu):** żywy silnik wpadł w **fałszywy HALT**
„spadek od szczytu −100% (szczyt $840 728)". Przyczyna: `account_total_value` nogi krypto
doliczał papierowy snapshot Alpaca (~$840k) do konta Kraken €120 → zatruty „szczyt” →
pozorny drawdown −100%. Fix (`c89d9c9`): izolacja konta Kraken (osobny broker/EUR), ryzykiem
konta live rządzi tylko noga krypto, plus jednorazowe re-bazowanie zatrutego szczytu. Otwarta
pozycja NIGHT/EUR **nietknięta**. Po wdrożeniu halt schodzi sam na najbliższym cyklu.

**Werdykt: „bez istotnych zmian” po stronie DOWODU edge** (0 zamknięć), ale **duża zmiana reżimu**
(paper→live). Do obserwacji w kolejnych tygodniach: pierwsze zamknięcia, realny koszt prowizji
(taker 0,26%), oraz czy news-wyzwalane wejścia (jak NIGHT) trafiają lepiej niż czyste bramki techniczne.

### Wpis interwencyjny — 2026-11-24 (breakeven od +1R — koniec „z zielonej na −5%” + uczciwy lejek wejścia)
Skarga właściciela (żywe konto): *„Czemu bot przekręca się na czerwono z pozycjami, które
były na zielono?! Nawet wyjść na zero nie potrafimy?”* — ALGO/EUR zamknięte stopem −4,9%,
ATOM/EUR −4,8%, obie po tym jak były na plusie.

**Diagnoza (read-only, mechanika wyjść):** była **martwa strefa ochrony zysku**. Przy
krypto stopie ~4,8% (vol-skalowany, min 4%):
- breakeven uzbrajał się dopiero od szczytu **+8%** (stały `crypto_breakeven_trigger_pct=8`) ≈ **1,7R**,
- trailing uzbrajał się od **+9,6%** (2R).

Więc pozycja, która urosła na zielono o **+2…+8%** i zawróciła, **nie miała ŻADNEJ ochrony
zysku** (ani breakeven, ani trailing) — jechała aż do twardego stopu −4,8%. Dokładnie
„z zielonej na −5%”. To nie był błąd wykonania (wyjścia działały), tylko **zbyt późny próg**.

**Fix (`breakeven_trigger_r`, sprzężony ze stopem):** breakeven uzbraja się teraz od
**+1R = 1×(vol-skalowany stop)**, proporcjonalnie do zmienności monety:
- spokojna moneta (stop 4%) → breakeven od **+4%** szczytu (było +8% — martwa strefa O POŁOWĘ mniejsza),
- zmienna moneta (stop 18%) → breakeven od **+18%** (proporcjonalnie, bez whipsawu na szumie).

Dodatkowo `crypto_breakeven_lock_pct=0.5`: zamknięcie na **~+0,5%** zamiast dokładnie na
wejściu, żeby po prowizji Krakena (~0,5% w obie strony) wyjść **faktycznie na zero**, nie na
stracie na samych opłatach — wprost „wyjście na zero”, o które prosił właściciel. Knoby bazowe
neutralne (`breakeven_trigger_r=0` → akcje/stary stały próg bez zmian). Panel pozycji pokazuje
teraz stan **„zysk chroniony breakevenem”** zamiast gołego „czekam”.

**Druga skarga — „Po co to się wyświetla?”** Panel LEJEK WEJŚCIA mówił *„Zero prób wejścia
w 7 dni — silnik nie znalazł ani jednego kandydata (… nie bramki niżej)”*, choć `ocen: 51`.
To było **mylące/nieprawdziwe**: filtr wykonalności (ordermin×cena Krakena) odrzucał ocenionych
kandydatów **CICHO, zanim** stali się zalogowaną próbą BUY (żeby nie spamować logu „€3,81 < €4,24”)
→ lejek ich nie widział → fałszywie raportował „brak sygnału”. Prawda: to **bramka kapitału**
(konto €120 za małe na min. zlecenie większości par), nie brak sygnału. Fix: (1) nowy kubełek
lejka **„Za mało kapitału na min. zlecenie Krakena”**, (2) uczciwy nagłówek (nie twierdzi już
„nie bramki niżej”), (3) throttlowana notka obserwowalności (1×/60 min) — lejek pokazuje
prawdziwą bramkę bez spamu. Zero dotknięcia ścieżki handlu.

Testy **589/589**, ruff czysto. To usunięcie strukturalnej luki ochrony zysku + uczciwość
panelu, nie curve-fit pod wynik. Obserwujemy, czy odsetek „zielona→strata” spada.

**Dogrywka tego samego dnia (polecenie właściciela: „zwiększ limity pod krakena, ogarnij
sprzedawanie za późne”):** limity sizingu były kalibrowane pod konto **$600k** (paper) i na
**€120** dławiły wszystko — pozycje schodziły poniżej min. zlecenia Krakena, połowa konta
siedziała bezczynnie. Przekalibrowane pod małe konto:

| Knob | Było ($600k) | Teraz (€120) | Na €120 |
|---|---|---|---|
| `crypto_max_position_pct` | 10% | **30%** | €36 sufit/para |
| `crypto_auto_deploy_max_position_pct` | 15% | **25%** | €30 cel/pozycja → ~3-4 wykonalne |
| `crypto_max_total_exposure_pct` | 50% | **85%** | €102 w grze (było €60 bezczynne) |
| `auto_deploy_min_cash_usd` | €25 | **€10** | deployuj póki mieści się realne zlecenie |

Blowout-guard trzyma dalej: cap ekspozycji (85%), dzienny limit wejść (5), min-hold, limit
zlecenia vs obrót (25%). **Uwaga na przyszłość:** to kalibracja pod MAŁE konto — przy
znaczącym wzroście wrócić do ~10%/parę (lekcja blowoutu HYPE: na dużym koncie jedna para ≤10%).

**Wyjścia dociśnięte** (skarga „sprzedaje za późno / oddaje zysk”): `crypto_reward_risk_ratio`
2.0→**1.5** (trailing uzbraja się na +1.5R zamiast +2R) i `crypto_breakeven_trigger_r`
1.0→**0.75** (breakeven już od +0.75R). Dla typowej monety (stop 4%): breakeven od **+3%**,
trailing od **+6%** (było +8%). Monety dzikie skalują się proporcjonalnie (bez whipsawu na
szumie). Testy **591/591**, ruff czysto. Świadomy wybór „raczej zablokuj zysk niż oddaj” —
kosztem okazjonalnego wcześniejszego wyjścia z runnera; obserwujemy na żywych danych.

### Wpis — 2026-11-26 (WDROŻONE 10 propozycji — próg płynności $200k rdzeniem)
Właściciel: „wdrażaj 10 wszystkie". Przed wdrożeniem ZWALIDOWANE backtestem (499 par, 2 lata):

**#1 Próg płynności (NAJWAŻNIEJSZE):** `crypto_scanner_min_dollar_vol_usd` $2k→$200k. Backtest
po medianowym dolarowym obrocie: $0=−44%, $50k=+37%, **$200k=+52% (68% traf, +0.44R, maxDD 9%)**,
$500k=+18%, $5M=+2%. Każdy próg zamienia stratę w zysk — płynność to zmienna dominująca.
**#2** biała lista majorów — subsumowane przez #1 (próg zawęża uniwersum do ~27 płynnych).
**#3** entry-veto płynności (`crypto_min_entry_dollar_vol_usd=$200k`) — twarde weto w eligible_new,
łapie news-pompy mikrocapów omijające skaner (MOODENG/PROS/BLUR). **#4** kontrarian ON (wcześniej).
**#5** bramki bez luzowania (dowód: bez nich −90%). **#6** cap zlecenia vs obrót — już aktywny
(`crypto_max_order_vs_dollar_vol_mult=0.25`). **#7** spread-gate 0.8→0.5. **#8** reżim ON —
backtest ($200k): 76% traf/+0.64R vs 68%/+0.44R (OFF). **#9** rewalidacja 6 lat na prodzie =
następny krok (mój test 2 lata dzienne). **#10** podłoga €100 (wcześniej).

**Pełny pakiet w backteście ($200k + kontrarian + reżim ON): 76% trafności, +0.64R, +44% zwrot,
+84% alpha vs BTC, maxDD 9%.** Z −44%/−76% (cały rynek) na +44% (płynne) — ta sama mechanika,
inne uniwersum. Caveat: 2 lata/~29 zamknięć, świece dzienne proxy; obserwujemy żywo, podłoga €100
chroni. Testy 600/600.

### Wpis — 2026-11-26 (WIELKI BACKTEST 5270 trejdów — UNIWERSUM to wszystko)
Właściciel: „przeprowadź 100000 transakcji bez pominięcia niczego, wnioski + 10 propozycji".
Odpalone na CAŁYM rynku Kraken EUR: **499 par, 298 813 barów dziennych (~2 lata), 5 270 realnych
transakcji** (Kraken limituje historię do 720 barów/parę, więc skala idzie szerokością; literalne
100k wymagałoby handlu śmieciem, co test pokazuje = −90%).

**NAJWAŻNIEJSZE: uniwersum to zmienna dominująca.** Ta sama strategia kontrariańska:
- 14 płynnych majorów: 65% trafności, +0,38R, **+23%**, maxDD 7,6%
- 499 cały rynek (z altami): 43% trafności, −0,15R, **−44%**, maxDD 58%

Różnica +23% vs −44% to WYŁĄCZNIE uniwersum. Bot krwawi, bo handluje niepłynnymi altami
(MOODENG/PROS/BLUR — news-pompy), nie dlatego, że logika jest zepsuta. Na płynnych majorach
strategia DZIAŁA. Próg płynności skanera (`crypto_scanner_min_dollar_vol_usd=2000` = $2k/dzień)
jest katastrofalnie za niski — wpuszcza mikro-płynny śmieć.

**Robustness #1:** kontrarian > momentum TRZYMA się na 5270 trejdach (−44% vs −67%, 43% vs 40%,
niższy DD wszędzie) — włączenie #1 było słuszne RELATYWNIE, ale nie czyni strategii wygraną na
szerokim rynku. **Bramki wejścia (breakout/ADX/min_score) są krytyczne** — bez nich −90%/93% DD.
**Regime:** ochrona w 2025 (+22% alpha vs BTC), krwawienie w 2026 (−20% alpha). 10 propozycji
w notatkach sesji; kluczowa #1: drastycznie podnieść próg płynności (handluj majorami, nie altami).

### Wpis — 2026-11-26 (BACKTEST: wejście kontrariańskie bije momentum — włączone)
Właściciel: „napraw wejścia (#1)". Diagnoza: `entry_confluence` dodaje punkt za RSI ≥ 45,
więc kupuje momentum RÓWNIEŻ przy wykupieniu (RSI 75-88 = szczyt) → 8% trafności na żywo
(kupowanie górek). Zbudowany wariant kontrariański: punkt RSI tylko w strefie cofnięcia
[40,65] + twarde weto gdy RSI > 65 (nie gonić szczytu).

**Backtest (Kraken osiągalny przez proxy — Yahoo nie; 2 lata dziennych, 14 par EUR, ta sama
mechanika wejść/wyjść co live):**

| Metryka | MOMENTUM (obecne) | KONTRARIAN |
|---|---|---|
| Trafność | 51,5% | **65,4%** |
| Expectancy | −0,068R (traci) | **+0,38R (zarabia)** |
| Zwrot | −21,9% | **+23,1%** |
| Alpha vs BTC | +17,9% | **+62,9%** |
| Max drawdown | 38,5% | **7,6%** |
| Wejść | 109 | 29 (selektywniej) |

Kontrarian zamienia stratną strategię w zyskowną, z 5× niższym drawdownem. **Włączone**
(`crypto_contrarian_entry_enabled=True`). Przebija stary wpis „RSI-veto pogarszało" (tamto
6 lat i samo veto; to pełny pullback+veto na danych 2 lat). **Caveat uczciwy:** próbka 2 lata/
~26 zamknięć (nie 6 lat/≥50), świece dzienne jako proxy dla silnika 1h → obserwujemy żywy
wynik, rewert = flaga False. Downside ograniczony podłogą konta (#4, €100). Testy 599/599.

### Wpis — 2026-11-26 (dwa bugi wyjścia: ręczne zamykanie + profit-lock)
Skarga właściciela: *„nie działa ręczne zamykanie pozycji, pewnie automat też nie łapie
zysku w 'zysk do wzięcia'”*.

**Bug 1 (potwierdzony, naprawiony):** endpoint `/sell-all` czytał saldo przez
`balances.get("LINK/EUR")`, a Kraken kluczuje salda po **bazie** (`"LINK"`). Lookup po
parze → qty=0 → **404 na KAŻDEJ pozycji Kraken** → przycisk Sprzedaj nigdy nie działał.
Relikt po Alpace. Fix: lookup po bazie + test regresyjny.

**Bug 2 (rozjazd panel↔silnik, naprawiony przez „A"):** automat mechanicznie DZIAŁAŁ
(rekoncyliacja się zgadzała, realne sprzedaże wychodziły), ALE panel pokazywał „zysk do
wzięcia" od +3% i obiecywał realizację „przy pierwszym cofnięciu", a silnik nie miał takiej
reguły — wychodził dopiero breakeven (powrót do zera), trailing (+6%) albo hard-TP (+15%).
Dziura +3%..+6% nie bankowała zysku (pogłębiona po wyłączeniu partial-TP). Właściciel wybrał
**„A" — niech silnik faktycznie bierze zysk**: nowy **profit-lock** (`crypto_profit_lock_min_pct=3`,
`giveback=1.5`) — gdy szczyt ≥ +3% i cena cofnie się 1.5% od szczytu, a wciąż na plusie →
sprzedaj, bankuj. Realizuje to, co panel obiecuje. Akcje nietknięte (min_pct=0). Testy 597.


Polecenie właściciela: *„analizuj strategię pod nowe realia, nie trzymaj się staroci”*.
Audyt wykazał mechanikę projektowaną pod **$600k paper / Alpaca / szeroki portfel**, która
na **€120 realnych na Krakenie** jest martwa albo szkodzi. Wdrożone (wybór właściciela 2+3+4+5):

- **(2) Drabinka partial-TP OFF** (`crypto_partial_take_profit_enabled=False`). Na małym koncie
  każdy szczebel (1/3 przy 1.5R, 1/3 przy 3R) to osobna transakcja × 0.26% fee, a kawałek z €30
  ledwo nad min-zlecenia. Jedno czyste wyjście (trailing/breakeven/stop/hard-TP) = mniej prowizji,
  mniej bałaganu księgowego.
- **(3) Korelacyjny de-risk OFF** (`crypto_correlation_sizing_enabled=False`). Mnożnik 0.85^N
  ścinał już-malutkie pozycje poniżej min (to on dobił ATOM do €3.81). Przy 3-4 pozycjach
  dywersyfikacja korelacyjna i tak niemożliwa — lepiej WYKONALNE pozycje niż dust.
- **(4) Uniwersum-fallback /USD→/EUR.** Live idzie z dynamicznego skanera Krakena (/EUR), ale
  statyczny fallback to był wciąż `BTC/USD,ETH/USD,…` — relikt po Alpace wskazujący pary
  NIEISTNIEJĄCE na tym koncie. Przepisane na płynne majory /EUR.
- **(5) Bankuj mocny zysk** (`crypto_hard_take_profit_pct` 40→**15**). Dowód: trailing oddawał
  zysk, a runnery do +40% nigdy się nie materializowały (śr. wygrana +0,34% przed zawróceniem).
  +15% brany CAŁY outright, zanim cofnie. Świadomy koszt: ucięty gruby ogon powyżej +15%.

**Ustalenie kluczowe (gap w kodzie):** `crypto_fee_pct=0.26` jest tylko KSIĘGOWANE
(`fee_usd` na transakcji), NIE wchodzi do decyzji wejścia/wyjścia. Breakeven-lock +0.5% łata
to przy wyjściu na zero, ale cele/wejścia nie mają fee-hurdle. **Odłożone do decyzji:**
(1) fee-aware progi, (6) core-satellite (hold BTC/ETH + satelita), (7) regime-gate w bessie.
Testy **592/592**, ruff czysto. Noga akcji nietknięta (overrides tylko krypto).

### Tydzień 6 — 2026-11-15 (silnik WZNOWIONY, księgi uzgodnione, czysta era — ale 0 wejść: BTC w bessie)
**Przełom tygodnia: silnik znów żyje.** Właściciel 11-11 uzgodnił księgi z brokerem
(re-sync phantomów — **residual $0**, rozjazd $226k rozwiązany) i odblokował silnik;
mark-epoch ustawił **czystą erę pomiaru od 2026-11-11 09:30**.
- **Zamknięcia / trafność / realized (czysta era):** **0 / n/d / $0** — silnik otworzył **zero** nowych pozycji.
- **Dlaczego 0 wejść:** filtr reżimu HTF (`crypto_regime_filter_enabled`) blokuje longi, gdy **BTC < 100-dniowa średnia**. BTC ~$71k przy 100-dniowej ~$77,4k, **stracił 200-dniową** 11-12 — makro-bessa, bot siedzi w gotówce **zgodnie z projektem**.
- **Konto:** **$608 850** — płasko w/w, całość w gotówce (krypto $0).
- **vs BTC: +12,35%** — ale to **NIE edge**, tylko efekt niewchodzenia w spadający rynek. Zero zamkniętych trejdów = zero dowodu umiejętności.
- **Koncentracja:** n/d (brak transakcji).
- **Koszt AI:** **$3,07 / $9** — świadomie **już nie $0**: włączony **Claude-shadow** (log-only, zero handlu) zbiera dowody pod decyzję o LLM, co ~4h, pod twardym limitem budżetu.

**Naprawione w tygodniu:** (1) martwy stop-loss PEPE — wyjście odbijało się od 403 (float ULP > saldo brokera); fix potwierdzony na żywo (PEPE domknięte −11,3%). (2) R30 (etykiety R + feature store + walidacja OOS). (3) UX overflow (nagłówki/liczby w kafelkach).

**GO-LIVE: NIE.** Kryterium 1 (≥50 zamknięć / ≥3 tyg) — **0 zamknięć nowej ery**. „Bije BTC" formalnie TAK, ale bez ani jednego trejdu to nie dowód edge, tylko bessa + gotówka. Do obserwacji: jeśli bot **tygodniami** nie zrobi wejścia (BTC pod 100-dniową), to sam w sobie wniosek — ta strategia handluje tylko w hossie BTC.

### Tydzień 5 — 2026-11-08 (silnik zapauzowany cały tydzień — zero handlu, zamrożone)
**Brak aktywności.** Silnik krypto **zapauzowany** przez właściciela od ~10-29
(`crypto_paused=true`) — przez cały tydzień **0 transakcji**, `day_realized $0`.
- **Zamknięcia / trafność / realized:** brak nowych (nic nie handlowano) — żadnych nowych dowodów pod GO-LIVE.
- **Konto:** $609 471 — płasko tydzień-do-tygodnia (dzień/tydzień −27,5%, od szczytu **−39%**).
- **vs BTC / koncentracja:** n/d (brak transakcji).
- **✅ Koszt AI ≈ $0 potwierdzony:** listopad spend **$0,14 / $9** (LLM wyłączony od 10-29 [17ba8e2]).

**Otwarte (czeka na decyzję właściciela):** (1) rozjazd baza↔broker **$226k** — phantom HYPE
(2848 szt. w naszej bazie, broker ma 0); maleje tylko wraz z markiem HYPE, nie znika. Do
wyboru: reset papierowego konta Alpaca albo kod re-syncujący ledger. (2) Wznowienie silnika
(mechanika + cap koncentracji + bramka płynności, bez LLM) — potrzebne, by w ogóle zbierać
dalej dowody. **GO-LIVE: NIE** (pomiar zamrożony; drawdown 39% i tak łamie próg).

### Tydzień 4 — 2026-11-01 (blowout HYPE — załatany kodem; LLM wyłączony; silnik na pauzie)
**Najgorszy tydzień projektu.** Po włączeniu LLM (10-26) + podniesieniu limitów silnik
wlał **$231 742 w HYPE/USD** (niepłynna mikro-moneta, ~27% konta) w 3 zleceniach/30 min —
fille po jednej zamrożonej cenie okazały się fikcją, a konto rozjechało się z brokerem.
- **Zamknięcia:** 21 w oknie, **trafność 0%**, **realized −$25 345** (expectancy −$1 207/zamknięcie).
  Pomiar wciąż zatruty bazą kosztową z ery blowoutu, ale kierunek jednoznaczny.
- **vs BTC:** BTC ~płasko w oknie; strategia głęboko pod kreską — **NIE bije BTC**.
- **Koncentracja:** katastrofalna — jedna moneta (HYPE $232k) zniosła cały tydzień → red flag „1–2 strzały".
- **Konto:** $609 461 — od szczytu **−39,1%** (drawdown > 30% = czerwona flaga złamana).

**Reakcja (za wyraźną zgodą właściciela):** (1) monitor rekonsyliacji baza↔broker + baner
[ae787c0]; (2) anty-blowout: twardy cap koncentracji 20% w GŁÓWNYM torze decyzji (dotąd
egzekwowany tylko w auto-deploy — luka, przez którą wszedł HYPE) + bramka płynności 8×
dziennego obrotu [ae787c0] — zweryfikowane na transakcjach po deployu: zero przerośniętych
wejść, rozmiary wiązane płynnością; (3) **LLM wyłączony** [17ba8e2] — przepalał budżet (272%,
$24,5 z $9) i zatwierdzał złe wejścia; listopad spend **$0,04** (potwierdzone — reset + off = $0).
Silnik od ~10-29 **zapauzowany** przez właściciela (`crypto_paused=true`).

**GO-LIVE: zdecydowanie NIE** — złamane naraz: drawdown 39% (>30%), poniżej BTC, wynik oparty
na 1 blowout. Otwarte: rozjazd baza↔broker **$255k** (phantom HYPE w naszej bazie, broker ma 0) —
do decyzji właściciela: reset papierowego konta Alpaca albo kod re-syncujący ledger. Czysty
pomiar możliwy dopiero po wznowieniu silnika (mechanika + nowe zabezpieczenia) i zebraniu
≥3 tyg / ≥50 zamknięć BEZ blowoutu.

### Wpis — 2026-10-18 (mniejsze, liczniejsze pozycje — z dala od limitu $200k)
Właściciel: „Rob" (zgoda na propozycję mniejszych pozycji). Przyczyna serii 403: na
koncie $1M pozycje po ~25% = ~$250k ocierały się o limit $200k/zlecenie Alpaki.
Zmiana (tylko krypto): `crypto_max_concurrent_positions` 4→7 (całe uniwersum — kapitał
rozkłada się drobniej, nie obraża się na żadną monetę), `crypto_max_position_pct` 40→20
(twardy sufit pary), nowy override `crypto_auto_deploy_max_position_pct=15` (cel
pojedynczego wejścia). Na $1M: ~$150k/pozycja, pułap $200k → zlecenia z buforem pod
limit; razem z pro-aktywnym clampem + reaktywnym retry (acc50be) 403 znikają u źródła.
Skala-niezależne (%): na $100k to $15k/pozycja. Akcje nietknięte. Backend 410/410, ruff ok.

### Wpis — 2026-10-18 (reaktywny guard limitu notional — koniec z 403 na wyjściach)
Mimo clampa z 88f7e2c wróciły 403 (wyjścia $203-204k > $200k). Przyczyna: pro-aktywny
clamp liczy rozmiar z `get_price`, która bywa rozjechana z wyceną Alpaki — qty wychodzi
odrobinę za duże. Fix: w `_submit_order` łapię dokładnie ten błąd (40310000), wyłuskuję
WŁASNY notional Alpaki z komunikatu i ponawiam RAZ, skalując rozmiar do min(limit, nasz
cap)×0.98. Bulletproof, bo opiera się na liczbie policzonej przez Alpakę, nie na naszej
cenie. Testy test_alpaca_notional_retry (+ nie ponawia innych 403). Backend 410/410, ruff ok.

### Wpis — 2026-10-14 (limit notional/zlecenie — Alpaca odrzuca > $200k)
Na nowym (większym) koncie % sizingu wygenerował zlecenie **$250k**, a Alpaca ma
twardy limit **$200k notional na pojedyncze zlecenie** (403 code 40310000) → zlecenie
odrzucone W CAŁOŚCI, kapitał nie wchodził. Fix: knob `max_order_notional_usd=190000`
(bufor pod limit) + clamp w `_execute_trade` na BUY **i** SELL — duże wejście/wyjście
dzieli się na kawałki ≤ limitu (auto-deploy i mechaniczne wyjścia dobijają resztę w
kolejnych cyklach; lepiej sprzedać część niż dostać 403 i nie sprzedać nic). Testy
test_order_notional_cap (BUY+SELL). Backend 405/405, ruff czysty.

### Wpis — 2026-10-14 (Podłącz konto Alpaca z panelu — bez dostępu do serwera)
Problem: reset lustra zadziałał (realized/budżet/peak=0, halt zdjęty), ale saldo
dalej ujemne (cash −$85k, equity −$64k), bo apka patrzy na STARE zdmuchnięte konto,
a Alpaca nie daje resetu konta właścicielowi. Podmiana kluczy w env wymaga serwera,
do którego nie ma dostępu. Rozwiązanie wykonalne z apki: endpoint + sekcja „Podłącz
konto Alpaca". Wklejasz klucze paper w panelu → serwer weryfikuje je u Alpaki
(odczyt salda), zapisuje jako runtime-owy override w SystemState, nakłada na
współdzielony singleton get_settings() (wszystkie AlpacaClient czytają ten obiekt →
przełączenie konta bez restartu), zdejmuje HALT i re-bazuje szczyt. Silniki zostają
w STOP (świadomy START). Override wczytywany też na starcie (przetrwa restart).
Bezpieczeństwo: konto paper; klucze NIE w repo; `serialize()` dostał listę
_SENSITIVE_COLUMNS i nie zwraca już ani override'ów, ani (naprawione) session_secret.
Backend 403/403, ruff czysty, front build OK. sw v65.

### Wpis — 2026-10-14 (bezpiecznik rozjechanego konta — halt KONTA, nie blacklista monet)
Dodany twardy guard w risk_manager.update_portfolio_value: gdy equity ≤ 0 (jak przy
blowoutcie −$61k), automat sam się HALTuje z jawnym powodem „Konto pod wodą … NIE
blacklista monet". To halt CAŁEGO konta — żadna moneta/indeks (BTC/ETH/alty) NIE jest
piętnowana; po resecie/zasileniu i ręcznym Wznów handel wraca na pełnym uniwersum.
Lepki (nie znika nowym dniem — to ubytek kapitału, nie okno kroczące). Cel: rozjechane
konto już nigdy samo nie ruszy. Auto-degradacja i auto-blacklist pozostają WYŁĄCZONE
dla krypto — uczymy się na wszystkim, nie obrażamy na żaden ticker. Test
test_underwater_account_trips_halt. Backend 399/399, ruff czysty.

### Wpis — 2026-10-14 (BLOWOUT + fix: konto na ujemnej gotówce, bezpiecznik zdusił)
Co się stało: konto zjechało na **cash −$117 597 / equity −$61 506**, bezpiecznik
dzienny strzelił (*„limit strat −174,6%"*) → `is_halted=true`, bot STANĄŁ. To NIE
były nowe straty z handlu (realized bez zmian −$13 950, day_realized=0) — to
**dźwigniowy blowout**: szybka rotacja 24/7 (force-trade, wejścia co 1-2 s;
$179k kupna/$190k sprzedaży w 2 dni na koncie ~$83k) + saldo Alpaki, które nie
nadążało księgować fillów → pętla auto-deploy czytała „gotówkę-widmo" i kupowała
ponad stan.
Fix (wybór właściciela: „napraw + wróć selekcję, potem halt"):
1. **Anty-lewar guard** w `_run_auto_deploy`: lokalny licznik NETTO wydanej gotówki
   w cyklu; po każdym zleceniu `cash = min(saldo_brokera, gotówka_startowa − netto)`.
   MINIMUM = zawsze konserwatywnie, opóźnione saldo nie pozwoli przepłacić.
   Regresja w `test_auto_deploy_clamps_spend_when_broker_cash_lags` (LaggingAlpaca).
2. **Koniec force-trade:** `crypto_entry_min_score` 0→1 — wejście wymaga ≥1 sygnału
   konfluencji, więc rotacja przestaje mielić wszystko (główny wzmacniacz blowoutu).
Backend 396/396, ruff czysty. UCZCIWIE: guard łapie wyścig WEWNĄTRZ cyklu (udowodniony
sub-sekundowymi wejściami); jeśli głębszą przyczyną jest margin/siła nabywcza paper-
konta Alpaki (fille na dźwigni mimo cienkiej gotówki), potrzebny będzie dodatkowo twardy
limit „tylko za realny cash" — do oceny, jeśli się powtórzy. Halt trzeba zdjąć ręcznie
w apce (Sterowanie), a konto na ujemnym equity najpewniej wymaga RESETU paper, bo
handel z −$61k equity nie ma sensu.

### Wpis — 2026-10-13 (mózg LLM ON na krypto — Claude co 8h czyta newsy+funding)
Diagnoza: `crypto_full_analysis_every_minutes=0` → noga krypto NIGDY nie odpalała
pełnej analizy Claude, więc krypto-newsy (CoinDesk/Cointelegraph/Decrypt…) i
funding/OI/long-short/F&G tylko SIĘ ZAPISYWAŁY, nie sterowały wejściami (silnik
czysto mechaniczny). Potwierdzone na żywo: tylko 2/107 decyzji krypto miało
news_snapshot, choć market_context 87/87. Wybór właściciela: włącz analizę co 8h,
ale ZOSTAW force-trade. Zmiana: `crypto_full_analysis_every_minutes` 0→480.
Heartbeat wymusza pełną analizę Claude (sonnet-5) ~3×/dzień — LLM realnie czyta
newsy+strukturę i decyduje wejścia; mechaniczny auto-deploy + stopy biegną 24/7
między wywołaniami. Koszt ~$5-6/mies (stawki sonnet $3/$15 za 1M tok.) — mieści się
w budżecie $9. `entry_min_score=0` i auto_deploy ZOSTAJĄ (Claude dokłada warstwę,
nie zastępuje mechaniki). Akcje nietknięte (full_analysis=0). ruff + testy profili
zielone. UCZCIWIE: brak dowodu, że warstwa LLM bije mechanikę — to eksperyment do
zmierzenia, nie pewniak; nadzór policzy, czy decyzje z analizy są lepsze niż force
mechaniczny. Reversible: ustaw 0.

### Wpis — 2026-10-12 (auto-blacklist OFF dla krypto — hamulec, który parkował kapitał)
Właściciel: „zdejmij blacklist". Auto-blacklist (3 stopy/24h → kwarantanna 48h) przy
force-trade churnie wypychał alty na 2 dni i parkował kapitał — niechciane w fazie
zbierania danych. Nowy knob `crypto_auto_blacklist_stop_count=0` + override →
auto_blacklist_stop_count. ZOSTAJĄ hamulce anty-whipsaw: 60-min cooldown po stopie
i 180-min reentry po pełnym wyjściu (ich właściciel nie zdejmował). Weryfikacja:
baza (akcje) =3 nietknięte, krypto efektywnie =0. ruff + testy profili zielone.
Reszta ochrony (stopy/cap/breaker/halt 30-40-55%) gra. Reversible: ustaw >0.

### Wpis — 2026-10-25 (Czysty pomiar: odcięcie blowoutu od werdyktu, bez niszczenia danych)
Nadzór ujawnił, że scorecard/werdykt krypto był ZATRUTY blowoutem dźwigniowym z
14-15.10 (−$113k, błąd operacyjny już naprawiony): trafność „0%", bilans monet
−$113k, fantomowe pozycje — bo walk szedł po całej historii. „Żeby było dobrze"
(prośba właściciela): dodany CUTOFF krypto bez kasowania danych.
- `crypto_stats_epoch_default = 2026-10-16` — osobny start pomiaru obecnej
  strategii (po blowoutcie). Pełna historia ZOSTAJE w logu.
- `effective_epoch(state, settings, venue)` — dla krypto bierze crypto epokę;
  ręczny „Świeży start" (SystemState.stats_epoch) nadal ma pierwszeństwo globalnie.
- Scorecard (trafność/zamknięcia) liczy od epoki krypto; zakładka Monety i
  Werdykt (próbka/win-rate/expectancy/asymetria) odfiltrowane do `stats_since`.
Efekt: werdykt mierzy NOWĄ strategię, nie błąd operacyjny. UCZCIWIE: wartość
konta dalej pokazuje realne −12,7% od szczytu (to się stało), ale OCENA strategii
nie obwinia jej za bug. Wynik netto (życiowy realized) zostaje osobno. Nietknięte:
noga akcji (własny stats_epoch_default), dane (0 skasowanych). Backend 444/444,
front tsc/eslint/vitest/build ok, sw v68.
DOKOŃCZONE (prośba właściciela „rób"): RE-ANCHOR benchmarku BTC. `_crypto_benchmark_
baseline(..., since=epoch)` bierze teraz pierwszy snapshot OD epoki krypto (16.10),
nie najstarszy — więc alpha vs BTC liczy wzrost konta vs trzymanie BTC OD punktu po
blowoutcie, nie od zatrutego początku. Czysty odczyt: zero mutacji stanu, zero
utraty danych, fallback na najstarszy gdy brak snapshotu po epoce. Test re-anchoru
dodany. Alpha jest teraz w 100% czysta. Backend 445/445.

### Wpis — 2026-10-24 (TOR 2: altseason-gate ODRZUCONY — negatywny wynik)
Hipoteza z walk-forward: „edge jest tylko w altseasonie, więc bramkuj alty do
altseasonu, inaczej trzymaj BTC". Zmierzone na 10 latach (walk-forward 4 okna,
bramka tylko w BACKTEŚCIE, żywy silnik nietknięty):
- BEZ gate: pobiło BTC 1/4, mediana alfy −20.9%, 4/4 dodatni zwrot.
- Z gate: pobiło BTC 1/4, mediana alfy **−57.9%** (GORZEJ), tylko 2/4 dodatni zwrot.
Gate zepsuł nawet okno altseasonu (alfa +226% → +17%) i wepchnął okna 3-4 na minus.
Powód: proxy „mediana zwrotu altów > BTC" to sygnał SPÓŹNIONY — wchodzi za późno w
dobrym oknie, piłuje w chopie. **WERDYKT: hipoteza odrzucona, NIE wpinam do żywego.**
Kod bramki zostaje (domyślnie OFF, backtest-only) jako udokumentowany negatywny
wynik. Lekcja: prosty timing altseasonu tej strategii nie ratuje. Stały wniosek bez
zmian: system jest OBRONNY (lepszy Calmar/mniejszy DD niż BTC), nie bije BTC na
zwrocie i nie ma powtarzalnej przewagi. GO-LIVE dalej NIE. Koniec dorzucania
mechanizmów na ślepo — następny krok to ZBIERAĆ żywą próbkę na naprawionym skanerze.

### Wpis — 2026-10-24 (SKANER BYŁ MARTWY W PRODUKCJI — zdiagnozowane i naprawione)
Właściciel: „czemu nic nie kupuje przy większym scope?". Instynkt trafny — skaner
24/7 (sztandarowa funkcja Partii 1) był w PRODUKCJI efektywnie martwy, a nikt tego
nie widział, bo dashboard pokazywał statyczną listę zamiast wyniku skanera.
Ścieżka (wszystko na danych z żywego prod przez snapshoty):
1. Dołożona OBSERWOWALNOŚĆ skanera (universe/pool_size/scored/skips/liquidity w
   /status + stanie). Wcześniej zero wglądu.
2. Sygnał: **36 par z Alpaki, 0 zrankowanych** → handel tylko BTC.
3. Przyczyna (liczniki skips): **illiquid 36/36** — nie dane, nie chop, tylko filtr.
4. Dane: Alpaca to MIKRO-giełda — BTC ~$247k/d na JEJ księgach (nie globalne
   miliardy), mediana par ~$6k, a 3 topowe „obroty" to stablecoiny. Próg płynności
   **$5M był 20× ponad BTC** → kosił wszystko.
5. Fix z danych: próg **$5M → $5k** + **wykluczenie stablecoinów** (USDC/USDT/...).
POTWIERDZENIE PO WDROŻENIU: scored **0 → 15**, uniwersum = BTC, PAXG, AAVE, ETH,
DOT, AVAX, LINK, SOL — w tym AAVE/DOT/PAXG spoza statycznej 7-tki. Skaner realnie
poszerza scope i rankinguje po sile vs BTC. UCZCIWIE: to odblokowuje MOŻLIWOŚĆ
handlu 24/7 na szerszym rynku, nie zmusza do zakupów — wejścia dalej zależą od
bramek jakości i rynku (w chopie bot słusznie czeka w gotówce). Lekcja: funkcję
trzeba było ZMIERZYĆ na żywo, nie zakładać, że „skoro testy zielone, to działa".

### Wpis — 2026-10-24 (WALK-FORWARD na realnych 10 latach — TWARDY WERDYKT)
Puszczony na runnerze (Yahoo, 10 lat, 7 par, 4 okna OOS). Dane dociągnięte (bez 403).

**Zbiorczo (z 14 mechanizmami, bez Claude):** zwrot +2486% vs BTC +3640% → **alfa
−1154%**, maxDD **28.6%** (BTC 83.4%), CAGR 38.5% vs BTC 43.7%, Calmar **1.35** vs BTC
0.52, lat bijących BTC **4/10**, trafność 46.7%, expectancy **0.745R**, 244 zamknięcia.
**Baseline (mechanizmy OFF):** zwrot +4066% (alfa +426%), ale maxDD 46.8%, 6374
zamknięć, expectancy 0.049R (≈0 — czysty churn/hazard).

**Walk-forward OOS (sedno #15):** pobiło BTC **1/4 okien**, mediana alfy **−21%**
(min −134%, max +226%), `edge_consistent=NIE`.
| okno | zwrot% | BTC% | alfa% | trafność% | Calmar |
|---|---|---|---|---|---|
| 2017-05→2019-09 | 145 | 279 | −134 | 55 | 1.26 |
| 2019-09→2022-02 | 638 | 412 | **+226** | 54 | 5.32 |
| 2022-02→2024-06 | 37 | 61 | −24 | 47 | 0.60 |
| 2024-06→2026-10 | 4 | 23 | −19 | **24** | 0.05 |

**WERDYKT (bez lukru):** cała przewaga zbiorcza wisi na JEDNYM oknie (altseason
2020-21, +226% alfy). W 3 z 4 okien — w tym w 2 NAJŚWIEŻSZYCH — lepiej było trzymać
BTC. Ostatnie 2.3 roku: trafność spadła do 24%, Calmar 0.05 (prawie martwy). To
DOKŁADNIE czerwona flaga GO-LIVE „nie z 1–2 strzałów" — zapalona wprost.
Co mechanizmy ROBIĄ dobrze: tną maxDD prawie o połowę (47%→29%) i podnoszą
expectancy 15× przy 26× mniej trejdów — czyli bronią kapitału i są spokojniejsze
(Calmar 1.35 > 0.52 BTC). Czego NIE robią: nie biją trzymania BTC na zwrocie i nie
robią tego spójnie. GO-LIVE = NIE. Uczciwa lekcja: mamy system OBRONNY (lepszy Calmar,
mniejsze obsunięcie), nie system z powtarzalną przewagą zwrotu nad samym BTC.
Sweep: najlepszy Calmar 1.35 @ ryzyko 3% × 6 pozycji (bez zmian — to już ustawienia).

### Wpis — 2026-10-23 (AUDYT kodu po planie — sprzątanie + efektywność)
Pełny audyt pod kątem „czy każda część służy nauce i zarabianiu". Wszystkie nowe
mechanizmy Partii 1–5 POTWIERDZONE jako podłączone do żywej nogi krypto (scheduler
`_crypto_job` → `run_cycle(effective_settings(...,'crypto'))` → skaner/wyjścia/
wejścia/sizing). Znalezione i NAPRAWIONE:
1. **Martwy knob `crypto_allocation_pct`** — `venue_allocation_room` czytał dla krypto
   stockowy `alpaca_allocation_pct` (ukryty coupling: zmiana dla akcji ruszałaby
   krypto). Dodany `_alloc_pct_for(settings, venue)` — każda noga ma SWÓJ udział.
   Oba 100% → zero zmiany zachowania dziś, usuwa pułapkę. (+ ten sam fix w dashboardzie.)
2. **Martwa funkcja `_other_venue`** (relikt 2-nogowej logiki, 0 wywołań) — usunięta.
3. **Sprzeczne komentarze „force-trade (entry_min_score=0)"** w 3 miejscach, gdy realnie
   `crypto_entry_min_score=2` (tryb jakości od wniosku #5). Zły log myli przyszłe
   decyzje = szkodzi nauce. Komentarze doprowadzone do stanu faktycznego.
4. **Skaner bez cache** — pobierał ~40 dziennych świec KAŻDY cykl (~96×/dobę) mimo że
   momentum 30-dniowe prawie się nie zmienia w 15 min. Dodany cache rankingu per
   sygnatura wejścia na `crypto_scanner_cache_min=60` min; trzymane/BTC domykane
   zawsze świeżo. Oszczędza grubo ~95% fetchy skanera i ryzyko limitów API.
5. **Stackowanie de-risku mogło zbić setup do pyłu** — mnożniki #4/5 (×0.5) × #12
   (×0.85^N) × #14 (×0.5) MNOŻĄ się; w pesymistycznym zbiegu ~6% docelowego rozmiaru
   = pozycja-śmieć (działa PRZECIW zarabianiu). Dodana PODŁOGA łącznego de-risku
   `crypto_entry_size_floor_frac=0.25` — potwierdzony setup nie schodzi poniżej 1/4 celu.
Testy: +1 (cache skanera), backend 436/436, ruff (app+tests) ok. Szczegóły i wnioski
strategiczne — w podsumowaniu sesji.

### Wpis — 2026-10-23 (Partia 5/5: PROCES — walidacja walk-forward / OOS)
Partia 5 (warstwa procesu/pomiaru), wniosek #15 — KONIEC planu 14 ulepszeń.
- **#15 Walk-forward / out-of-sample** (`app/services/walk_forward.py` +
  `run_backtest.py --walk-forward K`): tnie historię na K ROZŁĄCZNYCH okien OOS i
  puszcza przez każde TEN SAM mechaniczny silnik (te same, niestrojone pod okno
  knoby), każdy symbol z własnym rozbiegiem (warmup) przed oknem. Agreguje: w ilu
  oknach pobiliśmy BTC, mediana/min alfy, najgorsze obsunięcie, i werdykt
  `edge_consistent` (przewaga trzyma się, gdy bijemy benchmark w ≥60% okien i
  mediana alfy > 0). To bezpośrednio adresuje czerwoną flagę GO-LIVE „nie z 1–2
  szczęśliwych strzałów" i pytanie „bijemy BTC KONSEKWENTNIE, czy raz".
  Narzędzie POMIARU — nie zmienia żadnego knoba na żywo.
- Uruchomienie: `python scripts/run_backtest.py --venue crypto --years 10 --walk-forward 4`.
- UCZCIWIE: na gładkim syntetycznym teście trend-follower ze stopami ZARABIA, ale
  przegrywa z kupić-i-trzymać w monotonicznym wzroście (spodziewane — stopy tną w
  każdym cofnięciu). Realny werdykt policzymy na danych Yahoo (10 lat) w CI.
Testy: +5 (podział na okna, werdykt, odrzucenie <2 okien, za mało historii,
format raportu), backend 435/435, ruff (app+tests) ok.

**PLAN UKOŃCZONY**: 14/15 ulepszeń wdrożonych w 5 partiach (pominięte świadomie #5
„rdzeń BTC" — decyzja właściciela). Każda partia: osobny commit + testy + wpis.
Partie: 1=skaner 24/7 · 2=wyjścia (ATR/drabinka/czasowe) · 3=wejścia (multi-TF/weto
funding-F&G/teza) · 4=ryzyko (korelacja/vol-target/cool-off) · 5=proces (walk-forward).
Wszystko TYLKO noga krypto (przez `_CRYPTO_OVERRIDES`), akcje nietknięte. Następny krok
nadzoru: po deployu potwierdzić zrzutem, że skaner podstawia dynamiczne uniwersum, a
nowe wejścia niosą tezę; potem zebrać próbkę ≥50 zamknięć i policzyć kryteria GO-LIVE.

### Wpis — 2026-10-23 (Partia 4/5: RYZYKO — korelacja, vol-targeting, cool-off)
Partia 4 (warstwa sizingu/ryzyka), wnioski #12/#13/#14. Tylko noga krypto.
- **#12 Sizing wg korelacji** (`crypto_correlation_sizing_enabled`, mult 0.85): alty
  są mocno skorelowane z BTC — N longów alt to w praktyce JEDEN lewarowany zakład na
  BTC. Każda już otwarta pozycja zmniejsza rozmiar następnego wejścia (×0.85^N):
  1. pełna, 2. ×0.85, 3. ×0.72… Przycięte podłogą `volatility_min_scale`. Tłumi
  „all-in w jedną korelację" bez blokowania dywersyfikacji. Helper
  `_correlation_size_mult`, wpięty w `_buy_size_pct`.
- **#13 Volatility targeting** — POTWIERDZONE jako już obecne i otestowane:
  `volatility_adjusted_size` skaluje rozmiar ×(referencja/vol) dla nazw zmienniejszych
  od referencji (krypto ref 3%), z podłogą 0.35 — każda pozycja wnosi zbliżone ryzyko.
  To był wniosek „vol-targeting"; działa w torze sizingu BUY.
- **#14 Cool-off po stratnym dniu** (`crypto_cooloff_after_loss_day_pct=5`, mult 0.5):
  gdy WCZORAJ (UTC) zrealizowany wynik ≤ −5% konta, DZIŚ nowe wejścia idą ×0.5 —
  chłodzimy się po złym dniu zamiast odgrywać. Łagodniejsze od twardej pauzy: dane
  nadal płyną (nauka). Helpery `_yesterday_realized_usd` + `_cooloff_size_mult`,
  wpięte w `_buy_size_pct`.
Oba mnożniki (#12,#14) mnożą się z istniejącym de-riskiem zatłoczenia (#4/#5), więc
w euforii + po stratnym dniu + przy pełnym portfelu wejście jest naturalnie malutkie.
Testy: +4 (korelacja, cool-off, suma wczoraj, vol-targeting), backend 430/430, ruff ok.
Następne: 5=proces (walk-forward / shadow-validation).

### Wpis — 2026-10-23 (Partia 3/5: WEJŚCIA — multi-TF, weto funding/F&G, teza na trejd)
Partia 3 (warstwa wejść), wnioski #6/#7/#8. Tylko noga krypto, akcje nietknięte.
- **#6 Potwierdzenie wyższej ramy czasowej** (`crypto_mtf_confirm_enabled`, 4h/SMA50):
  nowe wejście wymaga, by RAMA NADRZĘDNA (4h) też była w trendzie wzrostowym (cena >
  SMA50_4h), nie tylko sygnał 1h. Odfiltrowuje łapanie spadającego noża — odbicia 1h
  wbrew trendowi 4h. Policzone raz/cykl per symbol (`_htf_trend_ok`), gate w
  `eligible_new`. Fail-open przy braku danych (nie zamraża bota).
- **#7 Twarde weto kontrariańskie funding/F&G** — POTWIERDZONE jako już obecne i
  sformalizowane: `_new_entries_blocked` przy ekstremalnej chciwości (F&G ≥ 93) LUB
  zatłoczonych longach (funding BTC ≥ 0.15%) WSTRZYMUJE nowe longi (twardziej niż
  soft de-risk ×0.5 przy 85/0.08%, który też zostaje). To kontrarianizm: nie gonimy
  euforii. Dodany test krypto (blokuje przy 95/0.2%, przepuszcza przy 55/0.01%).
- **#8 Teza na każdy trejd + weto LLM** (`_entry_thesis`): każde wejście auto-deploy
  dostaje 1-linijkowe UZASADNIENIE w reasoning (konfluencja + reasons + momentum +
  ADX + potwierdzenie 4h + reżim + F&G/funding) — ZERO kosztu LLM, log/dziennik ma
  „dlaczego", nie gołe „auto-deploy". Weto LLM i tak działa osobno: gdy
  `crypto_llm_enabled` ON, SELL Claude'a → `veto_sell` pomija wejście w ten symbol.
Testy: +3 (multi-TF gate, teza, weto kontrariańskie), backend 426/426, ruff ok.
Następne: 4=ryzyko (korelacja/vol-target/cool-off), 5=proces (walk-forward/shadow).

### Wpis — 2026-10-23 (Partia 2/5: WYJŚCIA — stopy ATR, drabinka TP, wyjście czasowe)
Partia 2 (warstwa wyjść), wnioski #9/#10/#11. Tylko noga krypto (przez
`_CRYPTO_OVERRIDES`), akcje nietknięte.
- **#9 Stopy ATR / vol-skalowane** — POTWIERDZONE, że już działają: `dynamic_stop_loss_pct`
  skaluje twardy stop zmiennością instrumentu (`stop_loss_vol_mult × vol%`, przycięte do
  min/max), więc stop siedzi POZA normalnym szumem (krypto: mult 4, 4–18%). To był wniosek
  „stopy ATR" — zrealizowany już wcześniej, teraz sformalizowany i otestowany jako intencja
  (zamiast przepisywać na true-range High/Low, co nic by nie dało przy samych closes). Brak
  vol (mało historii) → spada do stałego stopu. Test: vol rośnie → stop rośnie, clampy grają.
- **#10 Drabinka TP + runner** (`crypto_partial_take_profit_r_2=3.0`, `_frac_2=0.33`): drugi
  szczebel realizacji. Szczebel 1 przy 1.5R bierze 1/3; szczebel 2 przy 3R bierze kolejną 1/3
  z RESZTY; runner (~45% startowej) jedzie dalej pod trailingiem/ratchetem. Lockuje więcej
  zysku z mocnego trendu, zanim trailing odda część przy cofnięciu od szczytu. Każdy szczebel
  odpala RAZ (znacznik poziomu w stanie, wstecznie zgodny ze starym bool). Baza (akcje):
  frac_2=0 → jeden partial jak dotąd, zero regresji.
- **#11 Wyjście czasowe** (`crypto_time_exit_hours=72`, `_min_gain_pct=1.0`): pozycja trzymana
  > 72h, która nigdzie nie dotarła (zysk < +1%) to MARTWY KAPITAŁ — tnę, zwalniam gotówkę na
  coś, co realnie się rusza (sedno przewagi 24/7). Liczone na końcu, po wszystkich mocniejszych
  wyjściach (stop/trend/breakeven/TP/trailing/partial mają priorytet) i po min-hold. Wiek od
  początku CIĄGŁEGO trzymania (`position_opened_at`), więc dolewki nie resetują zegara. Baza:
  0h = wyłączone.
Testy: 8 nowych (drabinka jedn.+integracja, czasowe, ATR/vol dla krypto), backend 423/423,
ruff ok. Następne: 3=wejścia (multi-TF / weto funding+F&G / weto+teza LLM).

### Wpis — 2026-10-23 (Partia 1/5: SKANER rynku 24/7 — koniec sztywnej 7-tki)
Właściciel po pełnej analizie: „rdzeń BTC — nie rób (ogranicza naukę), resztę wdrażaj".
Wdrożona Partia 1 (warstwa uniwersum), wnioski #1/#2/#3/#4:
- **#1 Skaner 24/7** (`market_scanner.py` + `crypto_scanner_enabled`): co cykl skanuje
  CAŁĄ handlowalną listę par USD Alpaki (`list_crypto_symbols`), rankinguje po sile i
  oddaje TOP-K (domyślnie 8) jako DYNAMICZNE uniwersum silnika — zamiast obracać te same
  7 altów. To przewaga „ręka na pulsie 24/7": bot sam podstawia to, co realnie rośnie.
- **#2 Siła względem BTC** (`crypto_scanner_rs_vs_btc`): ranking po momentum MINUS momentum
  BTC (altseason-gate), nie po gołym zwrocie.
- **#3 Filtr płynności** (`crypto_scanner_min_dollar_vol_usd=5M`): odrzuca cienkie mikro-alty.
- **#4 Auto-degradacja WRACA z wysokim progiem** (`crypto_auto_demote_*`: enabled, 20 zamknięć)
  — paruj chronicznego przegranego po realnej próbce, nie po szumie z 5.
Separacja: skaner wybiera KANDYDATÓW; o wejściu dalej decydują bramki (reżim/konfluencja≥2/
wybicie/ADX) + cała ochrona ryzyka. Trzymane pozycje zawsze zostają w uniwersum (można wyjść).
Fail-safe: błąd/pusta lista → fallback na statyczne crypto_symbols. Akcje nietknięte.
Testy test_market_scanner (5), backend 415/415, ruff ok. Kolejne partie: 2=wyjścia (ATR/
drabinka/czasowe), 3=wejścia (multi-TF/weto funding/weto+teza LLM), 4=ryzyko (korelacja/
vol-target/cool-off), 5=proces (walk-forward/shadow).

### Wpis — 2026-10-19 (5 wniosków z Tyg.2 WDROŻONE — powrót do jakości)
Właściciel: „wdrażaj wszystko" (po 5-punktowej analizie 0W/9L). Zmiany (tylko krypto,
akcje nietknięte):
- **#1 Filtr reżimu ON** (`crypto_regime_filter_enabled=True`, BTC vs MA100/1d) — brak
  nowych longów, gdy BTC pod średnią. To była przyczyna nr 1 strat (longi w risk-off).
- **#2 Anty-whipsaw** (`crypto_reentry_cooldown_min` 180→1440 = 24h) — koniec pętli
  kup→stop→odkup ten sam alt w godziny.
- **#3 Lock zysku wcześniej** (`crypto_ratchet_trigger_pct` 15→8) — wygrany od +8%
  zaciska trailing, żeby nie zawrócił do straty (asymetria payoffu).
- **#4 Cap korelacji** (`crypto_max_total_exposure_pct` 60→50) — mniej „all-in" w 6
  skorelowanych altów, więcej gotówki.
- **#5 Selektywność** (`crypto_entry_min_score` 1→2, `breakout_entry_enabled` ON,
  `breakout_lookback` 10→20, `min_adx` 0→20) — wejście tylko na ≥2/3 konfluencji +
  realnym wybiciu + sile trendu; koniec handlu szumem. (Weto „down-tape" realizuje #1.)
Efekt: to świadome odwrócenie force-trade na JAKOŚĆ. Mniej, lepszych wejść; sits-out
w zjeździe. Reversible. Backend 410/410, ruff ok. Walidacja: backtest krypto na realnych
danych (dispatch crypto-backtest.yml) — wynik dopiszę. UWAGA: to zmiana na próbce <50,
ale wyraźny wybór właściciela po jednoznacznym wzorcu 0W/9L i pod konkretne przyczyny.

### Tydzień 3 — 2026-10-25 (silnik rozmieszcza kapitał; pomiar wciąż zatruty blowoutem)
Silnik ŻYJE (crypto_paused=False, paper), build ee09e34 (czyste epoki + re-anchor
BTC + zakładka Monety wdrożone). Konto **$869 348 — −13% od szczytu $1M, tydzień
−4,2%**. ZMIANA: bot zaczął rozmieszczać kapitał — **~27% zainwestowane** ($236k
krypto / $633k gotówki), wcześniej 100% gotówka. Skaner zdrowy: **20 par** (było 8).
- **Trafność / realized / vs-BTC: wciąż NIEMIERZALNE czysto.** Log transakcji do
  25.10 jest zdominowany odwijaniem blowoutu z 14-15.10: pozycje otwarte pod
  dźwignią/ujemną gotówką, domykane później, niosą SKAŻONĄ bazę kosztową → avg-cost
  walk pokazuje ~same straty (17 „zamknięć" od 16.10, najgorsza AVAX −$21k). Odcięcie
  po DACIE SPRZEDAŻY tego nie czyści — pozycja straddlująca epokę wciąż ma zły koszt.
- Koncentracja: AVAX dominuje straty — sygnatura blowoutu, nie obecnej strategii.
- **GO-LIVE: NIE — i nieoceniany, póki książka nie oczyści się z pozycji blowoutowych.**
  Czysty pomiar zacznie się dopiero od pierwszego w PEŁNI czystego wejścia (świeża
  gotówka, brak dźwigni) albo po reset-historii na prodzie (destrukcyjny, decyzja
  właściciela). To jest ten sam „brak czystego baseline'u", który wskazałem w
  świeżej analizie architektury jako gap #1 pętli uczenia.
- Flaga infrastrukturalna: audit-snapshot NIE publikuje epoch-aware scorecardu appki
  (tylko status/trades/decisions), więc nadzór git-first nie widzi już policzonej,
  czystej liczby — liczy z surowego logu i dziedziczy skażenie. Do rozważenia:
  dołożyć scorecard krypto do zrzutu.
Werdykt: **bez istotnej zmiany wyniku** (tydzień −4,2% = ogon blowoutu + chop);
infrastruktura wyraźnie zdrowsza (skaner, obserwowalność, czyste epoki), ale realny
pomiar strategii nie ruszy, póki nie będzie czystej książki.

### Tydzień 2 — 2026-10-18 (nowa era: konto paper $1M od 10-14, build e9952d4)
Reset + nowe konto paper ($1M) 10-14; licznik od zera. Dane: trades.json, avg-cost walk.
- **Zamknięcia: 9 | trafność 0% (0W/9L) | realized −7,9% konta (−$79k) | total −8,6%.**
- Każde zamknięcie stratne, −1,7% do −6,7% (śr. ~−5%/trejd). vs BTC: BTC kupiony i
  **trzymany** — jedyna nie-stratna pozycja; wszystko, czym bot obracał, straciło →
  strategia głęboko PONIŻEJ „trzymania BTC".
- **Koncentracja:** strata rozłożona równo na 6 altów (SOL ~−$19k najgorszy, dalej
  ETH/DOGE/AVAX/LTC/LINK ~−$10-13k) — systematyczna, nie 1-2 pechowe trejdy.
- **Drawdown −9,6%** od szczytu (próg 25/30/55% — jeszcze nie złamany, ale rośnie).
- **Kontekst:** cały tydzień risk-off (S&P −1,95%, regime „neutral", krypto szeroko
  w dół) — więc część to rynek, nie sama strategia.
- **GO-LIVE:** złamane — poniżej BTC ✗, expectancy<0 ✗, trafność 0% ✗; drawdown 9,6%<25% ✓
  (jeszcze), próbka 9<50 i <3 tyg ✗. **Werdykt: pogarsza się.**
- **Wzorzec do obserwacji (nie dostrajam — próbka za mała):** kupno altu → stop niżej →
  odkupienie TEGO SAMEGO altu. Jeśli po ~50 trejdach trafność zostanie przy ~0, to
  twardy sygnał, by wrócić selekcję/auto-degradację z wyższym progiem. Techniczne
  bramki bezpieczeństwa działają (403 limitu Alpaki rozwiązane: clamp + retry + mniejsze
  pozycje; anty-lewar; bezpiecznik konta). Nauka: pętla zbiera dane, LLM czyta newsy co 8h.

### Tydzień 1 — 2026-10-12 (start paper 2026-10-04, snapshot build 800d3ce)
Dane: branch `audit-snapshots`, trades.json (filtr krypto), average-cost walk.
- **Zamknięcia:** 61 | **trafność 28% (17W/44L)** | **realized −$9 382** | **expectancy −$154/trejd**.
- **Payoff BRUTALNIE asymetryczny:** avg win **$3**, avg loss **−$214**. To sygnatura churnu —
  wyjścia nie bankują nic na wygranych, a biorą pełne stopy na stratnych.
- **vs BTC:** strategia głęboko PONIŻEJ trzymania BTC (BTC w oknie ~płasko, −$17 na 1 zamkn.;
  strategia −$9,4k). Kryterium „bić BTC" — **ZŁAMANE**.
- **Koncentracja:** straty rozłożone na wiele trejdów (nie 1-2), gros z churnu AVAX/LTC/SOL
  6-7.10. Każdy alt na minusie: AVAX −$2,4k, LTC −$2,3k, LINK −$1,5k, DOGE −$1,4k, SOL −$1,2k, ETH −$0,6k.
- **Drawdown:** konto $88,1k vs szczyt $99,8k = **−11,7%** (w granicy 25%, ale trend zły).
- **Silnik:** żywy (crypto_paused=false, nie zhaltowany), paper=true, koszt AI ≈$0 (mechaniczny).
  Po wyłączeniu auto-degradacji (11.10 17:10) kapitał RUSZYŁ: crypto $21,7k→$71,7k, gotówka
  $66k→$16k (81% rozmieszczone); 3 nowe wejścia AVAX/LINK/SOL — jeszcze otwarte (unreal. +$343).

**Werdykt: pogarsza się wg kryteriów GO-LIVE (poniżej BTC, ujemny expectancy).** ALE to świadoma
faza force-trade/zbierania danych wybrana przez właściciela — NIE werdykt o „docelowej" strategii.
Kryteria GO-LIVE: próbka 61 zamkn. ✓ ale <3 tyg. ✗ · bić BTC ✗ · expectancy>0 ✗ · DD≤25% ✓ ·
nie z 1-2 trejdów ✓ · koszt AI≈$0 ✓. Największa lekcja do obserwacji: **asymetria payoffu** (win $3
/ loss −$214) — jeśli po setce uczciwych trejdów się utrzyma, to sygnał że mechaniczne wyjścia
tną zyski za wcześnie, a nie że „alty są złe". Bez zmian knobów (zgodnie z regułą nadzoru).

### Wpis — 2026-10-11 (auto-degradacja OFF dla krypto — ostatnia bramka force-trade)
Diagnoza z żywych decyzji: **83/87** nowych wejść krypto odrzucała JEDNA bramka —
auto-degradacja. Na prodzie była włączona (env) i zbanowała **6/7 uniwersum**:
LTC 0W/5L (−$2 334), LINK, AVAX, DOGE, ETH 1W/4L (−$600), SOL. Jedyny dozwolony =
BTC (już trzymany) → force-trade nie miał gdzie wejść, kapitał stał, w kółko
„nowe wejście zablokowane". Wyrok zapadł na ~5 trejdach z fazy churnu — czyli
dokładnie „mała próbka", na której NIE wyciągamy wniosków. Właściciel wybrał:
„wyłącz dla krypto, force-trade naprawdę wszystko". Nowy knob
`crypto_auto_demote_enabled=False` (override → auto_demote_enabled). Noga akcji
nietknięta (baza dalej wg env). Reszta ochrony (stopy/cooldown/breaker/cap/halt)
działa. UCZCIWIE: świadomy powrót do przegranych alt-ów pod zbieranie danych, nie
pod zysk. Backend 118/118 (profile+silnik), ruff ok. Reversible jednym knobem.

### Wpis — 2026-10-11 (NAUKA — self-review widzi WARUNKI RYNKU, nie tylko „co kupił")
Właściciel: „nauka nauka nauka". Audyt pętli uczenia na żywym stanie:
- Pipeline JEST kompletny i **dzienny** (nie tygodniowy): każde wejście/wyjście —
  także mechaniczne (auto-deploy, bez LLM) — zapisuje `reasoning` **oraz**
  `market_context_snapshot`; self-review co dzień destyluje 3-5 lekcji → `lessons_json`
  (cap 30) → wraca do kontekstu KAŻDEJ decyzji. Potwierdzone: **87/87** decyzji krypto
  ma wypełniony kontekst (funding BTC, OI 24h, long/short, Fear&Greed).
- **Luka:** destylacja czytała tylko `reasoning` i IGNOROWAŁA ten kontekst → lekcje
  płytkie („unikaj DOGE") zamiast przyczynowych. Surowiec był logowany i marnowany.
- **Fix (ta zmiana):** `_market_ctx_tag()` dokleja do każdej transakcji w prompcie
  warunki rynku `[F&G 61, funding -0,002%, L/S 1,45, OI24h +0,33%]`, a instrukcja
  każe szukać ZALEŻNOŚCI (przy jakich warunkach wejścia zarabiały/się sypały).
  Efekt: lekcje przyczynowe → przyszły Sonnet startuje „naładowany", nie na zero.
- To NIE jest knob strategii (zero wpływu na handel) — czysta jakość nauki. 395/395, ruff ok.
- UCZCIWIE o paliwie: 70 trejdów/7 dni, ale gros to churn AVAX z 10-07 (krwawienie
  na rundach) + 1 BUY BTC 10-09 i ~2 dni ciszy. Force-trade wszedł na żywo dopiero
  dziś 11:06Z — dopiero on wygeneruje gęstsze dane do tej lepszej destylacji.

### Wpis — 2026-10-11 (FORCE-TRADE — próg konfluencji krypto = 0)
Właściciel: „force-trade wszystko, akceptuję churn" (rynek boczny, kapitał stał).
crypto_entry_min_score=0 → auto-deploy ZAWSZE rozmieszcza gotówkę w najlepiej-
rankowany setup, nawet słaby. Razem z reżim/wybicie/ADX OFF + ryzyko 3%×4 =
maks. aktywność. UCZCIWIE: to świadomy powrót do churnu (per-symbol: małe alty
LTC/DOGE/AVAX/LINK/SOL to krwawce) — cena za zbieranie danych/naukę, NIE pod
bicie BTC. Ochrona (stopy/trend-exit/cooldown/breaker/cap/halt 30-40-55%) gra.
Reversible. Nadzór policzy pierwsze realne zamknięcia nowej, agresywnej konfig.

### Wpis — 2026-10-11 (bramki wejścia OFF — kapitał ma pracować na 24/7)
Mimo poluzowania (10-08) kapitał dalej stał w 100% gotówce dniami — na rynku
24/7 to bez sensu, a cel paperu to ZBIERAĆ DANE. Właściciel: „krypto to 24/7,
nic się nie da handlować? luzuj". Wyłączone dwie najtwardsze bramki wejścia +
ADX (wyraźna prośba):
- `crypto_regime_filter_enabled → False` (reżim HTF był ścianą),
- `crypto_breakout_entry_enabled → False` (wymóg nowego maksimum rzadko trafiał),
- `crypto_min_adx → 0` (ADX blokował w płaskim rynku).
Wejścia napędza teraz KONFLUENCJA (RSI/MACD/SMA, entry_min_score) + auto-deploy.
CAŁA ochrona ryzyka działa dalej: stopy vol, hartowany trend-exit, cooldown,
breaker serii strat, cap ekspozycji, bezpiecznik konta 30/40/55%. UCZCIWIE:
to powrót do wyższej rotacji (bliżej baseline'u z backtestu) — więcej wejść,
niższa jakość/trejd; świadomie, pod naukę. Reversible knobami. Obserwujemy, czy
ruszył handel.

### Wpis — 2026-10-08 (poluzowanie bramek wejścia — „bot ma się uczyć")
Nadzór pokazał: od wdrożenia 10 mechanizmów bot NIE zawarł ani jednej nowej
transakcji (konto płaskie, 100% gotówki) — nowe bramki (reżim HTF + wybicie +
ADX) w płaskim rynku są zbyt restrykcyjne. Na paperze cel to ZBIERAĆ DANE do
nauki, więc właściciel kazał poluzować. Zmiany (wyraźna prośba):
- `crypto_regime_filter_ma_period 200→100` (risk-on łapie szybciej),
- `crypto_breakout_lookback 20→10` (więcej wybić się kwalifikuje),
- `crypto_min_adx 20→12` (wpuszcza słabsze trendy).
UCZCIWIE: luźniej = WIĘCEJ wejść, ale NIŻSZA jakość/trejd (bliżej churnu z
backtestu). To świadomy kompromis pod naukę, nie pod „bić BTC". Reżim/stopy/
breaker dalej działają; wszystko reversible. Obserwujemy, czy wejścia ruszyły.

### Wpis — 2026-10-08 (strojenie ekspozycji: 1,5%×5 → 3,0%×4, decyzja z backtestu)
Backtest + sweep na 8 latach realnych danych (Yahoo, z runnera GitHub) pokazał,
że przy 10 mechanizmach bramki trzymają bota w gotówce → **1,5%×5 było
niedoinwestowane i przegrywało z trzymaniem BTC** (alpha ujemna). Frontiera
ryzyko/trejd × pozycje:
- 1,5%×5 (poprzednie): ~+550%, DD ~30%, **przegrywa z BTC**.
- 3,0%×4 (**wybrane, „agresywnie"**): +2713%, CAGR 51,8%, **Calmar 1,42**,
  alpha **+1363pp** vs BTC, DD ~37% (BTC: 77%).
Zmiana knoba `crypto_risk_per_trade_pct 1.5→3.0`, `crypto_max_concurrent_positions
5→4` (wyraźna zgoda właściciela). UCZCIWIE: backtest bez prowizji/slippage,
dzienny, 8-letni; 3% ryzyka/trejd to agresywnie (większe pojedyncze straty,
grubsze wahania na żywo). Bezpiecznik account-wide (30/40/55%) dalej chroni.
Obserwujemy żywy paper — werdykt dopiero na ≥50 zamknięciach / ~3 tyg.

### Wpis — 2026-10-07 (10/10 mechanizmów — dołożone wejścia #8/#9/#10)
Na prośbę właściciela („wszystko") dołożone 3 pozostałe (strona WEJŚĆ), po
doprowadzeniu świec OHLC do ścieżki wejścia (dotąd closes-only):
8. **Wejście na WYBICIE (Donchian 20)** — kup tylko gdy cena bije szczyt poprzednich 20 świec.
9. **Filtr siły trendu (ADX14 ≥ 20)** — wchodź tylko gdy trend realnie istnieje; pomija boki.
10. **Piramidowanie** — dokładka do WYGRYWAJĄCEGO (+8%) na nowym wybiciu, sufit 25% konta,
    nigdy do straty; zwolnione z limitu równoległych pozycji (dokładka ≠ nowy slot).
Nowe wskaźniki ADX (Wilder) i Donchian w `technical_indicators`; H/L pobierane z 200-świec.
⚠️ To strona WEJŚĆ — napięcie z lekcją „nie filtruj wejść restrykcyjnie". Wdrożone
świadomie na życzenie, każdy za knobem (wyłączalny), ale WARTO zwalidować backtestem na
prodzie, zanim uznamy je za poprawę. Testy 392/392, ruff czysty. 10/10 config-gated.

### Wpis — 2026-10-07 (10 mechanizmów podnoszących P(zysk), wdrożone 6/10)
Na prośbę właściciela („wszystkie") dołożone mechanizmy podnoszące
prawdopodobieństwo zysku, każdy za osobnym knobem (można wyłączyć przez `.env`;
akcje nietknięte — knoby bazowe off). **Wdrożone teraz (6):**
1. **Filtr reżimu HTF** — longi tylko gdy BTC nad SMA200 na D1; w chopie/bessie gotówka.
2. **Re-entry cooldown** — po KAŻDYM pełnym wyjściu blokada ponownego wejścia (180 min) — anty-churn.
3. **Trailing skalowany zmiennością** — podłoga trailingu = max(bazowy, 1.5×vol%); mniej wyrzutów na szumie.
4. **Cap ekspozycji** — brak nowych wejść przy ≥60% konta w grze (krypto skorelowane → „wszystko czerwone").
5. **Breaker serii strat** — 4 straty z rzędu dziś → pauza nowych wejść do rolki doby UTC.
7. **Pauza na przegrzaniu** — F&G ≥93 lub funding ≥0.15% → wstrzymanie nowych longów (twardziej niż de-risk).

**Czeka na backtest na prodzie (3):** #8 Donchian breakout, #9 ADX-gate, #10 piramidowanie —
wymagają świec OHLC w ścieżce wejścia (dziś tylko closes) i nie wrzucamy ich na ślepo.
#6 vol-targeting sizingu ~pokryte przez `volatility_adjusted_size`.
Uczciwie: 6 mechanizmów naraz = konfundowanie (nie odróżnimy per-mechanizm na małej
próbie). Dlatego config-gated — obserwujemy, czy churn/„wszystko czerwone" znika; w razie
czego wyłączamy pojedynczo. Testy 389/389, ruff czysty.

### Wpis interwencyjny — 2026-10-07 (diagnoza + fix trend-exitu)
Dane (venue=crypto, okno 2026-10-04 → 10-07, zrzut 14:22Z): **32 zamknięcia,
realized −$9 376, trafność 12% (4/28), expectancy −$293/trade**, śr. wygrana
**+0,34%** vs strata **−1,73%** (payoff 0.03×), mediana trzymania **3,9h**,
każda para na minusie. BTC w oknie ≈ **−1%** → aktywny handel **grubo przegrywa**
z trzymaniem BTC. Silnik żył (nie-halt, nie-paused), konto $87,8k, drawdown ~12%.

**Diagnoza (read-only):** winowajca to **trend-exit (SMA50 na 1h, bez bufora i
potwierdzenia)**. Sprawdzany co 15 min, pali się na pojedynczy tick pod średnią;
w płaskim rynku cena bez przerwy przecina SMA50 → zwycięzcy ścinani przy ~0%,
straty jadą do ~−1,7%, churn 32×/3 dni. To klasyczna porażka trend-followingu na
rynku **bocznym**, wzmocniona zbyt czułym exitem (jedno z „5 ulepszeń", dec6c2e).
Mechanika „pozwól zyskom biec" (breakeven 8% / ratchet 15% / hard-TP 40%) nigdy
nie dochodziła do głosu — trend-exit zamykał wcześniej.

**Fix (za zgodą właściciela „wdrażaj daleko"):** HARTOWANIE trend-exitu, zgodnie
z udokumentowaną lekcją „nie dokładać filtrów WEJŚĆ" — ruszamy tylko WYJŚCIE:
- bufor `crypto_trend_exit_buffer_pct=3%` (wyjście dopiero 3% pod średnią, nie tick),
- potwierdzenie `crypto_trend_exit_confirm_bars=2` (2 świece zamknięte pod średnią).
Reszta strategii bez zmian; knoby bazowe neutralne (akcje nietknięte). Próbka 3 dni
jest za mała na strojenie pod wynik, ale to usunięcie strukturalnie twitchy exitu,
nie curve-fit. Obserwujemy, czy payoff i trafność wracają do sensownych wartości.

### Tydzień 0 — start (2026-10-04)
- Paper włączony, konto $100k (sztuczne), silnik mechaniczny, LLM off.
- Zero transakcji jeszcze — zbieramy próbkę. Pierwszy realny wniosek po ~7 dniach.
