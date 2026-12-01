from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file="../.env", env_file_encoding="utf-8", extra="ignore")

    anthropic_api_key: str = ""
    # Every cycle is analyzed by the fast/cheap model first. Its decision is
    # trusted directly on HOLD or high-confidence BUY/SELL; a low-confidence
    # BUY/SELL (genuine doubt) is escalated to claude_model for a second,
    # more expensive opinion -- see ClaudeAdvisor.decide().
    claude_model: str = "claude-opus-4-8"
    claude_model_fast: str = "claude-sonnet-5"
    claude_escalation_confidence_threshold: float = 0.65
    # LEAN-AI (mały kapitał): domyślnie WYŁĄCZAMY eskalację do droższego modelu
    # (Opus). Każdy cykl to jedno tanie wywołanie modelu szybkiego -- to obcina
    # koszt AI, który przy małym koncie jest głównym progiem rentowności. Włącz
    # (=true) dopiero, gdy konto jest na tyle duże, że koszt Opusa to <2-3%/mies.
    # 2026-07-23 (decyzja właściciela: "Sonnet jest wystarczająco mądry"):
    # WYŁĄCZONE. PM leci wyłącznie na modelu szybkim (Sonnet-5) -- bez drugiego,
    # ~5x droższego wywołania na Opusie na każdym niepewnym cyklu. Główny sposób
    # na oszczędność tokenów w sesji regularnej, bez utraty jakości decyzji.
    claude_escalation_enabled: bool = False
    # Twardy bezpiecznik budżetu: gdy szacowany wydatek Claude w tym miesiącu
    # przekroczy claude_monthly_budget_usd, automat WSTRZYMUJE nowe wywołania
    # (nie pyta Claude, nie handluje automatycznie), zamiast palić budżet w
    # nieskończoność. Ręczne transakcje i mechaniczne wyjścia działają dalej.
    # 2026-07-24 (właściciel: "jak spadnie do 0 to haltuje"): WŁĄCZONE. Gdy
    # wydatek Claude w tym miesiącu osiągnie claude_monthly_budget_usd (= ile
    # tokenów załadowałeś), automat PRZESTAJE pytać Claude i otwierać nowe
    # pozycje. Mechaniczne wyjścia (stop/trailing) i tak biegną, więc otwarte
    # pozycje zostają chronione. Licznik "zostało $" jest na Konsoli na żywo.
    # 2026-11-09 (R16, meta-analiza): WŁĄCZONE na stałe jako twardy hamulec. Geneza:
    # LLM przepalił budżet do 272% ($24,5/$9), bo hamulca nie było. Dla KRYPTO jest
    # bezpieczny — przy wyczerpaniu budżetu krypto schodzi do mechaniki ($0, patrz
    # crypto_budget_fallback w run_cycle), więc darmowy silnik jedzie dalej; tylko
    # PŁATNE wywołania Claude się zatrzymują. Belt-and-suspenders pod powrót LLM.
    claude_pause_trading_at_budget: bool = True

    alpaca_api_key: str = ""
    alpaca_api_secret: str = ""
    # Klucze Kraken (noga krypto). Czytane z env KRAKEN_API_KEY/KRAKEN_API_SECRET,
    # albo nadpisywane RUNTIME z panelu („Podłącz Kraken") przez broker_credentials
    # -> działa bez dostępu do serwera. Puste => Kraken niedostępny (fallback Alpaca).
    kraken_api_key: str = ""
    kraken_api_secret: str = ""
    # Alpaca (unlike Kraken) has a real paper-trading environment with the
    # identical API -- set to True to rehearse safely on a simulated account
    # before flipping back to live. quote_currency drives how the dashboard
    # labels amounts (tickers have no quote-currency suffix, unlike crypto
    # pairs, so it does NOT need to appear in trading_whitelist).
    alpaca_paper: bool = False
    quote_currency: str = "USD"
    # --- VENUE NOGI KRYPTO (migracja na Kraken, Opcja D) ---
    # 'alpaca' (domyślnie, bez zmian) albo 'kraken'. Gdy 'kraken': noga krypto czyta
    # dane i (opcjonalnie) handluje przez KrakenClient (spot EUR), a quote_currency
    # nogi krypto jest ustawiane na EUR. Klucz z env serwera (KRAKEN_API_KEY/SECRET).
    crypto_venue: str = "kraken"
    # Bezpiecznik realnego handlu na Kraken: False = zlecenia tylko DRY-RUN (validate),
    # paper. True = REALNE zlecenia na żywej gotówce. Przełączone na True 2026-11-22 na
    # wyraźną decyzję właściciela („Dajesz") — klucz ma 'Create Orders', minima zleceń
    # Krakena zweryfikowane vs pozycja ~€12 (10% z €120), kontrola ryzyka (stopy/limity/
    # auto-halt) aktywna, pierwsza realna transakcja ~€12. Natychmiastowy stop: STER→Pauza.
    crypto_kraken_live: bool = True
    # Prowizja Kraken spot (taker ~0.26%). Odejmowana od „zysku bota" i liczona w
    # liczniku prowizji — na małym koncie (€120) koszt transakcyjny jest kluczowy
    # (udowodnione: koszty zjadają przewagę). Maker (limit post-only) ~0.16%.
    crypto_fee_pct: float = 0.26
    # Dzienny budżet prowizji jako % konta: gdy prowizje dziś > tego, blokuj NOWE
    # wejścia (anty-churn kosztowy). 0 = wyłączone.
    crypto_daily_fee_budget_pct: float = 1.5
    # Twardy limit wartości POJEDYNCZEGO zlecenia. Alpaca odrzuca zlecenia krypto
    # powyżej $200k notional (403 code 40310000). Przy większym koncie % sizingu
    # potrafił wygenerować zlecenie > $200k -> broker odrzucał je W CAŁOŚCI i kapitał
    # nie wchodził. Trzymamy bufor pod limitem: duże wejście/wyjście dzieli się na
    # kawałki ≤ tej wartości (auto-deploy i mechaniczne wyjścia i tak lecą co cykl).
    max_order_notional_usd: float = 190000.0

    # --- POZA SESJĄ (extended hours): DRUGI lot na TYM SAMYM koncie Alpaca ---
    # Ta sama para kluczy i to samo konto co sesja regularna, ale handluje w
    # pre-market (4:00-9:30 ET) i after-hours (16:00-20:00 ET). Poza sesją Alpaca
    # NIE przyjmuje zleceń MARKET ani ułamków -- tylko LIMIT na CAŁE akcje. Dlatego
    # ta noga gra WĄSKĄ listą TANICH, płynnych ETF-ów (całe sztuki muszą zmieścić
    # się w budżecie). Domyślnie OFF -- włącza się dopiero gdy egzekucja AH
    # (LIMIT/całe akcje) jest zbudowana i skonfigurowana.
    extended_enabled: bool = False
    # PEŁNE PRZEPIĘCIE NA KRAKEN (2026-11-22, decyzja właściciela „nie wracam do Alpaki"):
    # noga akcji (Alpaca, dzień + poza sesją) jest WYŁĄCZONA. Scheduler nie odpala jej
    # cykli, nie bije po API Alpaca, nie pisze snapshotów akcji — dzięki temu papierowe
    # konto Alpaca ($840k) nie zatruwa już ryzyka konta Kraken. Rewert: =True (wróci
    # pełna noga akcji). Krypto na Krakenie jedzie niezależnie (crypto_enabled).
    equities_enabled: bool = False
    # Tania, płynna whitelista ETF pod handel po godzinach (całe sztuki < ~$60).
    # Zarządzana automatycznie przez piątkowy auto-przegląd (dodaj/wyrzuć/sprzedaj);
    # to jest tylko seed startowy.
    extended_whitelist: str = "XLF,GDX,SLV,FXI,EEM,EWZ,KWEB"
    # Piątkowy auto-przegląd whitelisty POZA SESJĄ (whitelist_review): co piątek po
    # zamknięciu after-market wybiera z puli kandydatów te TANIE, płynne ETF-y,
    # które mieszczą się w budżecie (całe akcje), wyrzuca za drogie / niepłynne
    # (wyrzucone, jeśli trzymane, sprzedaje istniejący force-close przy najbliższym
    # pre-market) i dodaje nowe. Lista żyje w bazie (extended_whitelist_json);
    # te pola sterują doborem.
    extended_max_share_price: float = 60.0        # całe akcje muszą się mieścić
    extended_whitelist_target: int = 7            # docelowa liczba nazw
    extended_whitelist_review_enabled: bool = True
    # Szeroka pula kandydatów, z której piątkowy przegląd dobiera whitelistę:
    # tanie, płynne, NIElewarowane ETF-y (sektory, surowce, geografia).
    extended_candidate_pool: str = (
        "XLF,XLE,XLU,XLI,XLV,GDX,GDXJ,SLV,IAU,FXI,KWEB,EEM,EWZ,EWJ,INDA,"
        "TLT,HYG,KRE,SMH,IWM,VWO,ARKK,PSLV"
    )

    # --- DWA MÓZGI: osobne profile agresji per noga --------------------------
    # Bazowe knoby niżej to profil SESJI REGULARNEJ ("średnio agresywnie",
    # ułamki, MARKET). Noga POZA SESJĄ dostaje WŁASNY, OSTROŻNIEJSZY profil
    # (cieńsza płynność, szersze spready, całe akcje) -- te extended_* wartości
    # nadpisują bazowe TYLKO dla venue "extended" (patrz strategy_profiles.
    # effective_settings). Zmień tu, żeby dostroić handel po godzinach bez
    # ruszania sesji regularnej.
    # 2026-07-22 (decyzja właściciela): pełna agresja na wejściach -- większy
    # rozmiar pozycji i niższy próg pewności, żeby duża część kapitału realnie
    # wchodziła w mocne okazje zamiast siedzieć w gotówce. Geometria WYJŚCIA
    # (stop/trailing/take-profit) celowo NIE ruszona -- ochrona kapitału ma
    # zostać stała niezależnie od tego, jak śmiało wchodzimy.
    extended_risk_per_trade_pct: float = 2.2          # z 1.3 -- większy rozmiar per transakcję
    extended_max_concurrent_positions: int = 0        # kaganiec zdjęty -- Claude dobiera koncentrację
    extended_min_buy_confidence: float = 0.0          # próg pewności zdjęty -- decyduje Claude
    extended_max_new_positions_per_day: int = 0       # 0 = bez limitu
    extended_min_hold_minutes: int = 0                # 0 = bez limitu
    extended_max_position_pct: float = 90.0           # kaganiec zdjęty -- duży udział możliwy
    extended_reward_risk_ratio: float = 1.5
    extended_trailing_stop_frac: float = 0.5
    extended_partial_take_profit_frac: float = 0.50
    extended_partial_take_profit_r: float = 0.7
    extended_stop_loss_vol_mult: float = 4.0
    extended_stop_loss_min_pct: float = 1.5
    extended_stop_loss_max_pct: float = 8.0
    extended_volatility_reference_pct: float = 1.5
    # 2026-07-23 (oszczędność tokenów poza sesją): noga POZA SESJĄ (pre/after-
    # market) budzi Claude TYLKO na realnym katalizatorze, nie na rutynowych
    # tikach. Próg ruchu podniesiony 1.5 -> 3.0 (tylko mocne ruchy), a heartbeat
    # WYŁĄCZONY (0 = brak rutynowego budzenia) -- świeży news per-ticker i tak
    # obudzi Claude natychmiast (to jest sens tej nogi: łapać after-hours
    # earnings/newsy), plus jeden raz na starcie dnia. Mechaniczne wyjścia biegną
    # co poll niezależnie, więc otwarte pozycje dalej chronione.
    extended_price_move_trigger_pct: float = 3.0
    extended_full_analysis_every_minutes: int = 0
    # Poza sesją sprawdzamy rzadziej niż sesja regularna (cieńszy rynek, mniej
    # okazji, szersze spready) -- co 30 min (2026-07-22, decyzja właściciela).
    extended_poll_interval_minutes: int = 30
    extended_signal_timeframe: str = "15m"

    # --- Podział kapitału między dwie nogi (JEDNO konto Alpaca) --------------
    # Obie nogi grają jedną, wspólną gotówką. Każda może zaangażować najwyżej swój
    # PRZYDZIAŁ wartości konta w pozycje; sizing BUY jest przycinany do wolnego
    # miejsca w tym przydziale. 100/100 = brak limitu wzajemnego (mogą się
    # nakładać jako górne limity).
    alpaca_allocation_pct: float = 100.0
    extended_allocation_pct: float = 100.0

    # --- KRYPTO (venue "crypto"): trzeci lot na TYM SAMYM koncie Alpaca --------
    # Rynek 24/7 (brak sesji/holidays), pary kwotowane w USD ("BTC/USD"), handel
    # FRAKCYJNY (notional), zlecenia MARKET. To docelowy, główny venue po pivocie
    # na papier (2026-10): akcje wyszły ~na zero, a największym kosztem był LLM --
    # dlatego krypto startuje jako NAUKA na sztucznym kapitale (ALPACA_PAPER=true),
    # z tanim silnikiem (mechanika najpierw, LLM rzadko). crypto_enabled=False do
    # czasu pełnego podpięcia egzekucji (Faza 2) -- additive, nic nie psuje.
    crypto_enabled: bool = False
    # Ciasna, PŁYNNA lista par — FALLBACK, gdy dynamiczny skaner Krakena nie zadziała.
    # 2026-11-24: /USD -> /EUR. Live konto to Kraken spot EUR; stare /USD było reliktem
    # po Alpace i wskazywało pary NIEISTNIEJĄCE na tym koncie (martwy fallback). Płynne
    # majory /EUR, format Krakena (BTC/EUR mapuje się na XBTEUR przez cache par).
    crypto_universe: str = "BTC/EUR,ETH/EUR,SOL/EUR,LINK/EUR,AVAX/EUR,LTC/EUR,DOGE/EUR"
    crypto_allocation_pct: float = 100.0
    # --- SKANER RYNKU 24/7 (2026-10-23, wniosek #1/#2/#3) ---------------------
    # Zamiast sztywnej 7-tki: co cykl skanuj CAŁĄ handlowalną listę par USD Alpaki,
    # rankinguj po sile (momentum + siła względem BTC + wybicie), odfiltruj niską
    # płynność i handluj TOP-K. To jest przewaga „ręka na pulsie 24/7": bot sam
    # podstawia to, co realnie rośnie, zamiast obracać tych samych przegranych altów.
    crypto_scanner_enabled: bool = True
    # Ile najsilniejszych par w uniwersum handlowym (OBSERWOWANE monety). 2026-11-25:
    # 20 -> 40 (polecenie właściciela). top_k to tylko PULA KANDYDATÓW do rankingu —
    # faktyczne pozycje i tak ogranicza crypto_max_concurrent_positions + cap ekspozycji
    # + sizing. Stare 20 kalibrowane pod mikro-giełdę Alpaki (~15 punktowanych par);
    # Kraken spot EUR ma DUŻO więcej płynnych par, więc 40 = „rankinguj szerszy rynek,
    # trzymaj najlepsze kilka". Nie zwiększa ryzyka/koncentracji, poszerza wybór setupów.
    crypto_scanner_top_k: int = 40
    crypto_scanner_max_scan: int = 80             # górny limit par do skanu/cykl (throttle API); 2× top_k, żeby ranking miał z czego wybierać 40 najlepszych. Cache 60 min trzyma koszt w ryzach.
    crypto_scanner_momentum_days: int = 30        # okno momentum rankingu
    # #3 filtr płynności (śr. dzienny obrót $). Historia: 5_000_000 -> 5_000 (audyt:
    # Alpaca to mikro-giełda, mediana par ~$6k, BTC ~$247k/d). 2026-10-24: 5_000 ->
    # 2_000 — $5k siedział na medianie, więc uniwersum MIGAŁO 8↔15 (pary balansowały
    # wokół progu). $2k to już tylko PODŁOGA NA PYŁ (odcina ogon $220-$1k), uniwersum
    # stabilnie ~20+ par. Nie odblokowuje zakupów (o tym decydują bramki + rynek) —
    # stabilizuje i poszerza pulę kandydatów. (Obrót z wolumenu venue Alpaki.)
    # 2026-11-26 (#1/#2 — NAJWAŻNIEJSZA zmiana, backtest 499 par/298k barów/2 lata):
    # $2k było dla mikro-giełdy Alpaki. Na Krakenie EUR to był KORZEŃ strat — wpuszczał
    # niepłynne alty/memy (MOODENG/PROS/BLUR), które na żywo traciły. Backtest: ta sama
    # strategia = −44% na 499 par vs zysk na płynnych. 2026-11-27 (AUTO, po dostrojeniu
    # profit-locka): $200k->$50k. Przy ciaśniejszym profit-locku szersze uniwersum WYGRYWA:
    # 58 par ($50k) = +57% / maxDD 8.5% vs 27 par ($200k) = +42% / 8.5%. $20k dawał +60%,
    # ale maxDD skakał do 15% — za daleko. $50k to szczyt zwrotu przed wzrostem ryzyka.
    crypto_scanner_min_dollar_vol_usd: float = 50_000.0
    # #3 ENTRY-VETO płynności: twarde weto wejścia, gdy znany dolarowy obrót coina < progu
    # — łapie news-pompy mikrocapów, które omijają skaner (dynamiczne uniwersum z newsów).
    crypto_min_entry_dollar_vol_usd: float = 50_000.0
    min_entry_dollar_vol_usd: float = 0.0          # akcje/baza: wyłączone
    crypto_scanner_rs_vs_btc: bool = True         # #2 ranking po SILE WZGLĘDEM BTC (altseason), nie gołym zwrocie
    # Cache rankingu (audyt: efektywność). Momentum 30-dniowe prawie nie zmienia się
    # w 15 min, a bez cache skaner pobierał ~40 dziennych świec KAŻDY cykl. Trzymamy
    # ranking przez tyle minut; trzymane/BTC domykane zawsze świeżo. 0 = bez cache.
    crypto_scanner_cache_min: float = 60.0
    # Profil krypto (nadpisuje bazowe TYLKO dla venue "crypto" -- patrz
    # strategy_profiles._CRYPTO_OVERRIDES). Krypto jest DUŻO bardziej zmienne niż
    # akcje, więc stopy są szersze, a ryzyko/transakcję mniejsze (głębsze swingi).
    # Nastrojone na podstawie 8-letniego backtestu + sweepa (2026-10-07): przy
    # 10 mechanizmach bramki trzymają bota w gotówce, więc 1,5%×5 było
    # NIEDOINWESTOWANE i przegrywało z trzymaniem BTC. Frontiera: 3,0%×4 = sweet
    # spot (najwyższy zwrot ORAZ najlepszy Calmar ~1,4, bije BTC o ~1363pp,
    # obsunięcie ~37% vs BTC 77%). Wybór właściciela („agresywnie"). Agresywne —
    # większe pojedyncze straty; limit account-wide (30/40/55%) dalej chroni.
    crypto_risk_per_trade_pct: float = 3.0
    # 2026-10-18: 4 -> 7 (całe uniwersum). Mniejsze, liczniejsze pozycje: kapitał
    # rozkłada się na wszystkie monety zamiast 4 grubych paczek. Na większym koncie
    # grube paczki ocierały się o limit $200k/zlecenie Alpaki (seria 403); drobniejsze
    # pozycje + niższy auto_deploy_max_position_pct trzymają zlecenia pod limitem.
    crypto_max_concurrent_positions: int = 20  # 2026-10-24 (wyraźna zgoda właściciela): 7 -> 20. Cap ekspozycji 50% i tak wiąże pierwszy — więcej slotów = te same ~50% rozłożone na więcej MNIEJSZYCH, bardziej zdywersyfikowanych pozycji, nie większa ekspozycja.
    crypto_min_buy_confidence: float = 0.60
    crypto_max_new_positions_per_day: int = 5        # 2026-11-20 (zgoda właściciela: limit 3->5). Hamulec tempa przy odblokowanych altach: max 5 nowych wejść/dzień (lawina to był element blowoutu HYPE). 0 = bez limitu.
    crypto_min_hold_minutes: int = 60                 # krótsze trzymanie niż akcje (24/7)
    # 40 -> 20: twardy sufit udziału JEDNEJ pary (anty-koncentracja + z dala od
    # limitu $200k/zlecenie nawet przy piramidowaniu).
    crypto_max_position_pct: float = 50.0            # 2026-12-01: 30->50 (grubszy sizing na zgodę właściciela; backtest 18 par/2lata: +43%->+56% zwrotu, DD 4.7->5.5%, Calmar 4.3->4.6, trafność bez zmian — strategia tak selektywna, że nie przekoncentrowuje). Do 75% dopiero po potwierdzeniu edge'u na żywo. 2026-11-24 (go-live Kraken €120): 10->30. Stare 10% kalibrowane pod konto $600k; na €120 = €12 sufit/parę, poniżej progu wykonalności — bot nie mógł otworzyć sensownej pozycji. 30% na €120 = €36 (wykonalne), a blowout-guard trzyma CAP EKSPOZYCJI (max_total_exposure) + dzienny limit wejść. UWAGA: skalibrowane pod MAŁE konto — przy znaczącym wzroście konta wrócić do ~10% (lekcja blowoutu HYPE: na dużym koncie jedna para ≤10%).
    # ANTY-BLOWOUT NA NIEPŁYNNE (2026-10-27, wyraźna zgoda właściciela): pojedyncze
    # zlecenie nie może przekroczyć N× średniego dziennego obrotu $ monety (ze
    # skanera). Geneza: HYPE (~$2k/d obrotu) dostał $232k w 3 zleceniach = ~100×
    # dzienny wolumen — fille po jednej, zamrożonej cenie $81,36 okazały się fikcją,
    # a konto rozjechało się z brokerem o ~$360k (policzone w rekonsyliacji). Na
    # mikro-giełdzie Alpaki ROZMIAR musi być wiązany płynnością, nie tylko % konta:
    # 20% z $626k = $125k to wciąż 60× dziennego obrotu cienkiej monety. 0 = wyłączone.
    # 2026-11-19 („odblokuj alty, nie dopuść do blowoutu"): 8.0 -> 0.25. Przy
    # odblokowanych altach ROZMIAR musi być twardo wiązany płynnością: pojedyncze
    # zlecenie ≤ 25% średniego dziennego obrotu $ monety. 100×/60×/8× dziennego wolumenu
    # to fikcyjne fille po zamrożonej cenie (geneza blowoutu) — 0.25× to realny fill.
    crypto_max_order_vs_dollar_vol_mult: float = 0.25
    # WATCHDOG REKONCYLIACJI (R19/R24/R26, meta-analiza 2026-11-09): auto-halt, gdy
    # pozycje wg NASZEJ bazy rozjeżdżają się z saldem brokera o > tego % konta.
    # Geneza: blowout HYPE był AWARIĄ REKONCYLIACJI (baza myślała 2848 HYPE, broker
    # miał 0; rozjazd ~$226k), a P&L kłamał tygodniami ("+$1k" przy koncie −27%).
    # Progowe halty (30/40/55%) tego nie łapały, bo to nie była strata na wycenie.
    # Nie handlujemy, gdy księgi nie zgadzają się z brokerem — źródłem prawdy jest
    # broker. 0 = wyłączony. Podłoga absolutna poniżej (żeby drobny lag nie straszył).
    crypto_reconciliation_halt_pct: float = 1.0
    # Podłoga absolutna rozjazdu. Była €2000 (przy koncie €120 = „nigdy"); pod małe
    # konto Kraken obniżona do €25 (≈20% konta) — łapie realny brak pozycji, toleruje
    # drobny lag/zaokrąglenie. Halt rekoncyliacji i tak się SAMO-LECZY, gdy księgi
    # znów się zgodzą, więc przejściowy szum nie blokuje handlu na stałe.
    crypto_reconciliation_halt_floor_usd: float = 25.0
    # TRYB BTC-RDZEŃ (R12, meta-analiza): w reżimie INNYM niż potwierdzony wzrostowy
    # NOWE wejścia tylko w BTC (trzymaj BTC/gotówkę), bez rotacji niepłynnych altów.
    # Geneza: walk-forward pokazał, że rotacja altów PRZEGRYWA z trzymaniem BTC
    # (bije w 1 z 4 okien OOS, mediana alfy −21%). Domyślna pozycja w niepewności =
    # BTC. Alty wracają TYLKO w potwierdzonym up-reżimie (market_regime risk_on).
    # 2026-11-19 („odblokuj alty"): True -> False na WYRAŹNĄ zgodę właściciela. Alty mogą
    # teraz wchodzić też w bessie BTC. UWAGA: to zdejmuje ochronę PRZED słabszym wynikiem
    # (walk-forward: rotacja altów przegrywa z BTC w bessie, mediana alfy −21%) — ale NIE
    # otwiera blowoutu: ten trzymają twarde limity koncentracji (max_position_pct=10%),
    # płynności (order ≤ 0.25× obrotu) i tempa (max_new_positions_per_day=3). Rewert: =True.
    crypto_btc_core_mode: bool = False
    # mech#5 — FILTR SPREADU WEJŚCIA (ochronny, żywa kasa): tuż przed otwarciem
    # pozycji na Krakenie pobieramy bid/ask i liczymy spread. Jeśli szerszy niż
    # próg, wejście jest POMIJANE — na cienkim rynku sam spread zjada przewagę
    # (kupujesz po ask, zaraz warte bid). 0 = wyłączone (fail-open). Dotyczy
    # tylko NOWYCH wejść; wyjścia (stopy/cele) nigdy nie są blokowane. Brak danych
    # tickera => nie blokujemy (fail-open, nie dławimy na chwilowym braku kwot).
    crypto_max_entry_spread_pct: float = 0.5  # 2026-11-26 (#7): 0.8->0.5. Cieńsze alty mają szeroki spread, który zjada zwrot; zacieśnione po audycie (strategia żyje z płynnych, a tam spread i tak wąski).
    # mech#2 — ZLECENIA MARKETABLE-LIMIT NA WEJŚCIU (Kraken, żywa kasa). Zamiast
    # czystego market (pełny poślizg) wejście składamy jako limit przez księgę o
    # bufor %: wypełnia się od razu, ale NIE gorzej niż limit => twardy sufit
    # poślizgu (kluczowe na cienkich monetach jak NIGHT). Gdy precyzja ceny pary
    # nieznana -> fallback na market (bez ryzyka 'Invalid price'). Wyjścia/stopy
    # zostają market (gwarantowane wyjście). Bufor dobrany tak, by zawsze wypełnić.
    crypto_marketable_limit_enabled: bool = True
    crypto_limit_buffer_pct: float = 0.5
    # mech#15 — HALF-KELLY: rozmiar wejścia skalowany świeżą skutecznością (Kelly/2,
    # tylko w dół, cap bazy). NO-OP dopóki nie ma ≥ min_trades ZAMKNIĘĆ — zero
    # dostrajania na małej próbie (dyscyplina z dziennika: ~3 tyg / ≥50 transakcji).
    # Teraz (0 zamknięć) nie zmienia niczego; zacznie działać, gdy będzie track-record.
    crypto_half_kelly_enabled: bool = True
    crypto_half_kelly_min_trades: int = 20   # minimum zamkniętych transakcji, nim ruszy rozmiar
    crypto_half_kelly_floor: float = 0.25    # nigdy < 25% bazy (słaba passa nie zeruje wejść)
    # --- REAKCJA NA KATALIZATORY (R1+ z analizy „gdzie bot bije człowieka") ---
    # Filar INFORMACJA: bot czyta feedy 24/7 i reaguje na zdarzenia (hack/exploit/
    # unlock/delisting), zanim cena je wchłonie — gdy człowiek śpi. Rdzeń decyzyjny
    # jest config-gated i DOMYŚLNIE OFF; a nawet włączony startuje w trybie alert-only
    # (tylko alarmuje, NIE handluje), aż udowodni trafność. Dopiero potem 'act'.
    crypto_event_response_enabled: bool = True       # master-switch katalizatorów (mech#6): ON — ochronna blokada wejścia w zhakowaną monetę (scheduler), wymuszone wyjścia dalej w shadow (alert_only)
    crypto_event_action_mode: str = "alert_only"     # 'alert_only' (shadow) | 'act' (realne de-risk/blokady)
    crypto_event_exit_min_severity: float = 0.6      # próg powagi (0-1) na WYJŚCIE z trzymanej pozycji (hack/exploit/delisting)
    crypto_event_alert_min_severity: float = 0.3     # próg powagi na sam alarm (niżej = ignorujemy jako szum)
    crypto_event_unlock_block_days: float = 3.0      # blokuj NOWE wejście, gdy duży unlock monety w ≤ tylu dniach
    crypto_event_llm_enabled: bool = False           # klasyfikator LLM powagi/trafności zdarzeń (tanio: batch, tylko na prefiltrze); OFF = fallback keyword, zero kosztu
    # Cel pojedynczego auto-deploy. 2026-11-24 (go-live €120): 15->25. Na €120 cel 25%
    # = €30/pozycja -> ~3-4 WYKONALNE pozycje zamiast dust < min. zlecenia Krakena.
    # Twardy sufit (max_position_pct) i cap ekspozycji i tak wiążą.
    crypto_auto_deploy_max_position_pct: float = 45.0  # 2026-12-01: 25->45 (grubszy sizing, backtest-poparte)
    # 2026-11-24: 2.0->1.5. tp_arm = stop × ratio uzbraja TRAILING; niższe = trailing
    # rusza WCZEŚNIEJ (na +1.5R zamiast +2R), więc zwycięzca mniej oddaje przed wyjściem
    # (skarga „sprzedaje za późno / oddaje zysk"). Partial/breakeven osobno niżej.
    crypto_reward_risk_ratio: float = 1.5
    # TREND-FOLLOWING (dowody: time-series momentum to najmocniejsza, udokumentowana
    # przewaga w krypto — dekada walk-forward + 2020-25). Rdzeń: TNIJ STRATY szybko,
    # POZWÓL ZYSKOM BIEC. Dlatego NIE ścinamy każdego zwycięzcy sztywnym +6% (to był
    # ujemny skos: mały zysk, duży stop). Ride robi trailing, część lockuje partial,
    # a twardy TP łapie tylko paraboliczny blow-off. crypto_hard_take_profit_pct niżej.
    crypto_trailing_stop_frac: float = 0.6          # szerszy trail = dłuższa jazda trendem
    # 2026-11-24 (konto €120): drabinka partial WYŁĄCZONA. Na małym koncie każdy szczebel
    # to osobna transakcja (0.26% fee), a kawałek 1/3 z €30 ledwo nad min. zlecenia Krakena
    # — mnożenie prowizji i bałaganu księgowego. Jedno czyste wyjście (trailing/breakeven/
    # stop/hard-TP) wystarczy. Wrócić do ON przy większym koncie. Frac/r zostają jako nastawy.
    crypto_partial_take_profit_enabled: bool = False
    crypto_partial_take_profit_frac: float = 0.33   # (nieaktywne gdy enabled=False) zabierz 1/3 przy 1.5R
    crypto_partial_take_profit_r: float = 1.5
    # DRABINKA TP (#10): drugi szczebel przy 3R — zabierz kolejną 1/3 z RESZTY,
    # runner (≈45% startowej) biegnie dalej z trailingiem. Lockuje więcej zysku
    # z mocnego trendu, zanim trailing odda część przy cofnięciu od szczytu.
    crypto_partial_take_profit_r_2: float = 3.0
    crypto_partial_take_profit_frac_2: float = 0.33
    # WYJŚCIE CZASOWE (#11): po 72h bez ruchu (zysk < +1%) tnij — kapitał ma
    # pracować, a nie leżeć w pozycji, która nie potwierdziła tezy momentum.
    crypto_time_exit_hours: float = 72.0
    crypto_time_exit_min_gain_pct: float = 1.0
    crypto_hard_take_profit_pct: float = 15.0       # 2026-11-24: 40->15 („bankuj mocny zysk”, decyzja właściciela). Dowód: trailing oddawał zysk, a runnery do +40% nigdy się nie materializowały (śr. wygrana +0,34% przed zawróceniem). +15% = realny MOCNY ruch brany CAŁY outright, zanim cofnie. Świadomy koszt: ucięty gruby ogon powyżej +15%.
    crypto_stop_loss_vol_mult: float = 4.0
    crypto_stop_loss_min_pct: float = 4.0            # krypto rusza się 3-5%+ dziennie
    crypto_stop_loss_max_pct: float = 18.0
    crypto_volatility_reference_pct: float = 3.0     # „normalna" dzienna zmienność krypto
    crypto_price_move_trigger_pct: float = 4.0
    # 2026-10-13: 0 -> 480 (8h). Heartbeat wymusza PEŁNĄ analizę Claude co 8h na
    # nodze krypto, więc LLM realnie CZYTA krypto-newsy + funding/OI/long-short/
    # F&G i decyduje wejścia (dotąd te dane tylko się zapisywały — silnik był
    # czysto mechaniczny). Mechaniczny auto-deploy + stopy biegną dalej 24/7 między
    # wywołaniami. ~3 wywołania/dzień ≈ ~$5-6/mies (sonnet-5) — mieści się w budżecie
    # $9. Claude dokłada warstwę strategiczną, nie zastępuje mechaniki. Reversible:
    # ustaw 0, by wyłączyć heartbeat. (UWAGA: NIE jest to już force-trade — wejścia
    # przechodzą próg konfluencji crypto_entry_min_score=2, patrz niżej.)
    crypto_full_analysis_every_minutes: int = 480
    crypto_poll_interval_minutes: int = 15
    crypto_signal_timeframe: str = "1h"
    # SILNIK HYBRYDOWY: mechanika (wyjścia stopy/cele + wejścia auto-deploy wg
    # konfluencji) ZAWSZE jedzie; LLM (Claude) dokłada warstwę strategiczną —
    # wetuje/synteza na wejściach. Model: claude_model (Sonnet).
    # 2026-10-26: włączony. 2026-10-29 (wyraźna decyzja właściciela: „przejadło
    # wszystkie tokeny"): WYŁĄCZONY. Powód: (1) brak twardego hamulca budżetu
    # (claude_pause_trading_at_budget=False) -> LLM wołał Claude co cykl i przebił
    # budżet $9 do $24,5 (272%); (2) to LLM zatwierdził blowout HYPE i churn, przez
    # które konto zjechało -39% od szczytu. Mechanika (darmowa, $0) jedzie dalej.
    crypto_llm_enabled: bool = False
    # SHADOW-LLM (go/no-go dla LLM, 2026-11-11): gdy ON, co throttlowany cykl
    # pytamy Claude o rekomendację na ŻYWYCH danych i tylko JĄ LOGUJEMY (zero
    # handlu), żeby po kilku tygodniach ocenić, czy włączenie LLM dałoby przewagę
    # nad samą mechaniką — zanim znów wydamy realny kapitał/budżet na Claude.
    # Koszt kontrolowany: pytamy najwyżej raz na crypto_llm_shadow_min_interval_minutes
    # i NIGDY po wyczerpaniu budżetu miesięcznego.
    # 2026-11-11: WŁĄCZONY na wyraźną prośbę właściciela — zaczynamy zbierać
    # materiał dowodowy pod decyzję go/no-go dla LLM. Nadal ZERO handlu: Claude
    # tylko loguje, co BY zrobił. Koszt: ~6 pytań/dobę (co 4h), twardo pod budżetem.
    crypto_llm_shadow_enabled: bool = True
    crypto_llm_shadow_min_interval_minutes: int = 240
    crypto_auto_deploy_enabled: bool = True
    # Limity ryzyka DEDYKOWANE krypto (24/7, dużo wyższa zmienność niż akcje).
    # Gdy CRYPTO_ENABLED, to ONE są autorytatywne dla account-wide haltu (patrz
    # risk_manager.update_portfolio_value) -- bo stockowe 20%/25%/45% są zbyt
    # ciasne na normalny dzień krypto i fałszywie zatrzymywałyby bota. Dzienny
    # halt i tak sam schodzi na przełomie doby UTC; to bezpiecznik na prawdziwy
    # zjazd, nie na normalny ruch. Zmień w .env (CRYPTO_DAILY_LOSS_LIMIT_PCT itd.).
    crypto_daily_loss_limit_pct: float = 30.0
    crypto_weekly_loss_limit_pct: float = 40.0
    crypto_max_drawdown_halt_pct: float = 55.0
    # BEZPIECZNIK PODŁOGI KONTA (#4, decyzja właściciela 2026-11-26): gdy equity spadnie
    # do/poniżej tej kwoty (EUR), WSTRZYMAJ nowe wejścia do przeglądu — budżet nauki na
    # żywym koncie jest ograniczony tą liczbą. KLUCZOWE: to blokada samych WEJŚĆ, NIE halt
    # (halt zamraża też wyjścia — patrz check_take_profit_stop_loss). Wyjścia biegną dalej,
    # więc spadające pozycje nadal się domykają. Nielepkie: gdy konto odbije, wejścia wracają.
    # 2026-11-27: PODŁOGA DYNAMICZNA (decyzja właściciela). Zamiast stałej kwoty —
    # procent PONIŻEJ SZCZYTU konta (peak_account_value, przesuwany o wpłaty przez
    # record_deposit). Skaluje się sama: dorzucenie €100 podnosi szczyt -> podłoga rośnie
    # bez ręcznego resetu. floor = max(abs_usd, peak × (1 − pct/100)). pct=0 -> tylko stała
    # kwota (stare zachowanie); abs_usd=0 -> czysto dynamiczna. Przy €220 i 18% podłoga ≈ €180.
    account_floor_usd: float = 0.0           # akcje/baza: stała kwota wyłączona
    crypto_account_floor_usd: float = 0.0    # krypto: stała kwota OFF — używamy dynamicznej
    account_floor_pct: float = 0.0           # akcje/baza: dynamiczna wyłączona
    crypto_account_floor_pct: float = 18.0   # krypto: wstrzymaj wejścia przy −18% od szczytu konta

    # --- 5 ULEPSZEŃ STRATEGII (trend-following, strona WYJŚĆ/RYZYKA — nie
    # restrykcyjne weta wejść; backtest pokazał, że nadmiar filtrów wejścia szkodzi).
    # Pola bazowe neutralne (0/False = wyłączone -> akcje/POZA SESJĄ bez zmian);
    # wartości krypto nakładane przez _CRYPTO_OVERRIDES. ---
    # (1) Breakeven ratchet: gdy szczyt zysku >= trigger%, zwycięzca NIE może zejść
    #     poniżej wejścia -- zamykamy na ~zero zamiast oddać cały zysk w stratę.
    #
    # 2026-11-24: PROGI SPRZĘŻONE ZE STOPEM. Dawny stały crypto_breakeven_trigger_pct=8%
    #   przy stopie ~4.8% uzbrajał breakeven dopiero na ~1.7R — więc pozycja, która
    #   urosła +4% na zielono i zawróciła, spadała aż do stopu -4.8% BEZ żadnej ochrony
    #   (ani breakeven, ani trailing, który rusza dopiero na 2R). To była "martwa strefa":
    #   zielona pozycja kończyła na -5%. Teraz breakeven uzbraja się na breakeven_trigger_r
    #   * (zmienny) stop = 1R, proporcjonalnie do zmienności coina (spokojny ~4%, dziki
    #   ~18%), więc chroni zysk WCZEŚNIE bez whipsawu na dzikich altach. r=0 -> stary
    #   stały próg (akcje bez zmian). breakeven_lock_pct: zamknięcie minimalnie NAD
    #   wejściem, żeby po prowizji Krakena (~0.5% w obie strony) wyjść faktycznie "na zero",
    #   a nie na małej stracie na samych opłatach.
    breakeven_trigger_pct: float = 0.0
    crypto_breakeven_trigger_pct: float = 8.0
    breakeven_trigger_r: float = 0.0       # 0 = użyj stałego breakeven_trigger_pct (akcje)
    crypto_breakeven_trigger_r: float = 0.75  # 2026-11-24: 1.0->0.75. Uzbrój breakeven już na +0.75R (szczyt >= 0.75×stop), żeby MNIEJSZY zielony ruch był chroniony (skarga „sprzedaje za późno / z zielonej na stratę"). Niżej groziłby whipsaw na szumie.
    breakeven_lock_pct: float = 0.0        # akcje: wyjście dokładnie na wejściu
    crypto_breakeven_lock_pct: float = 0.5   # krypto: zamknij na ~+0.5% (pokrycie prowizji)
    # (1b) PROFIT-LOCK (2026-11-26, decyzja właściciela „A"): gdy pozycja była realnie
    #   na plusie (szczyt >= profit_lock_min_pct) i cofnie się od szczytu o
    #   profit_lock_giveback_pct, BIERZEMY ZYSK (sprzedaż 100%, póki wciąż na plusie) —
    #   zamiast czekać aż breakeven odda go do zera albo trailing (który rusza dopiero
    #   od +6%). To domyka „martwą strefę" +3%..+6%, w której dotąd nic nie bankowało
    #   zysku — i wprost realizuje to, co panel obiecuje przez „zysk do wzięcia".
    #   0 = wyłączone (akcje bez zmian). min_pct zestrojony z min_hold_profit_bypass_pct,
    #   żeby panel i silnik mówiły to samo.
    profit_lock_min_pct: float = 0.0
    # 2026-11-27 (AUTO-dostrojenie, backtest 27 płynnych par): arm 3.0->1.0, giveback
    # 1.5->1.0. Łapanie MNIEJSZYCH plusów podnosi trafność 76%->83% (mniej zielona→
    # czerwona — skarga właściciela), przy tym samym zwrocie (+42% vs +44%) i niższym DD
    # (8.5% vs 9.2%). Ten sam licznik trejdów — więcej wychodzi na małym plusie, nie na
    # minusie. giveback 1.0% bezpieczny pod żywy silnik intraday. Rewert: 3.0/1.5.
    crypto_profit_lock_min_pct: float = 1.0
    profit_lock_giveback_pct: float = 0.0
    crypto_profit_lock_giveback_pct: float = 1.0
    # (2) Winner ratchet: po dużym biegu (>= trigger%) zacieśnij trailing (×mult),
    #     żeby zablokować więcej zysku z silnego trendu.
    ratchet_trigger_pct: float = 0.0
    ratchet_trail_mult: float = 0.5
    crypto_ratchet_trigger_pct: float = 8.0  # 2026-10-19: 15→8 (wniosek #3) — wcześniejszy lock zysku: wygrany od +8% zaciska trailing, żeby nie zawrócił do straty (asymetria payoffu).
    crypto_ratchet_trail_mult: float = 0.5
    # (3) Trend-invalidation exit: zamknij, gdy cena spadnie pod swoją średnią
    #     trendu (SMA okresu) -- trend się złamał, nie czekaj na szeroki stop.
    trend_exit_ma_period: int = 0
    crypto_trend_exit_ma_period: int = 50
    # (3a) HARTOWANIE trend-exit (lekcja z żywego paper: SMA50/1h bez bufora =
    #     whipsaw na rynku bocznym -> zwycięzcy ścinani przy +0.3%, straty -1.7%,
    #     32 churny w 3 dni). Bufor: wychodzimy dopiero, gdy cena jest buffer_pct
    #     PONIŻEJ średniej (nie na pojedynczy tick 0.1%). Confirm_bars: dodatkowo
    #     wymagamy, by ostatnie N świec ZAMKNĘŁO się pod średnią (trwałe złamanie
    #     trendu, nie knot). 0/0 = zachowanie jak dawniej (akcje bez zmian).
    trend_exit_buffer_pct: float = 0.0
    crypto_trend_exit_buffer_pct: float = 3.0
    trend_exit_confirm_bars: int = 0
    crypto_trend_exit_confirm_bars: int = 2
    # (4)+(5) De-risk wejść przy ZATŁOCZENIU (kontrariańsko, bez twardego weta):
    #     Fear&Greed >= progu (ekstremalna chciwość) LUB funding BTC >= progu
    #     (longi zatłoczone) -> NOWE wejścia mniejsze (×derisk_size_mult).
    fng_derisk_above: float = 0.0
    funding_derisk_above_pct: float = 0.0
    derisk_size_mult: float = 0.5
    crypto_fng_derisk_above: float = 85.0
    crypto_funding_derisk_above_pct: float = 0.08
    crypto_derisk_size_mult: float = 0.5

    # ======================================================================
    # 10 MECHANIZMÓW podnoszących prawdopodobieństwo zysku na krypto (na prośbę
    # właściciela). Pola bazowe neutralne (0/False/"" = off -> akcje/POZA SESJĄ
    # bez zmian); wartości krypto nakładane przez _CRYPTO_OVERRIDES. Każdy za
    # osobnym knobem -> można wyłączyć pojedynczy przez .env bez redeployu.
    # Zaimplementowane TERAZ: #1 reżim HTF, #2 cooldown po każdym wyjściu,
    # #3 trailing skalowany zmiennością, #4 cap ekspozycji, #5 breaker serii
    # strat, #7 pauza na przegrzaniu. (#6 vol-targeting ~pokryte przez
    # volatility_adjusted_size; #8 Donchian / #9 ADX / #10 piramidowanie wymagają
    # świec OHLC w ścieżce wejścia + backtestu na prodzie -> osobny krok.)
    # ----------------------------------------------------------------------
    # #1 Filtr reżimu wyższego interwału: longi tylko gdy koszyk (domyślnie BTC)
    #    jest NAD swoją długą średnią na interwale dziennym (risk-on). W chopie/
    #    bessie bot siedzi w gotówce, zamiast łapać spadające noże.
    regime_filter_enabled: bool = False
    regime_filter_symbol: str = "BTC/USD"
    regime_filter_timeframe: str = "1d"
    regime_filter_ma_period: int = 200
    # 2026-11-19 (decyzja właściciela „B" — poluzuj filtr bessy): OFF. Makro-blok
    # HTF (żadnych longów gdy BTC < MA100) paraliżował silnik na tydzień+ w bessie
    # (0 wejść). Wyłączony, by bot handlował BTC także poniżej średniej i zbierał
    # dowody. UWAGA: pierwotny powód włączenia (longowanie ALTÓW w risk-off = 0W/9L)
    # jest NADAL chroniony przez crypto_btc_core_mode (alty blokowane, gdy BTC pod
    # trendem) + anty-lewar + cap 20% + płynność + stopy. Luzujemy filtr bessy, NIE
    # zabezpieczenia. Reversyjne: ustaw z powrotem True, by wrócić do „gotówka w bessie".
    crypto_regime_filter_enabled: bool = True  # 2026-11-26 (#8): OFF->ON. Backtest (próg $200k): reżim ON = 76% traf / +0.64R vs 68% / +0.44R (OFF). Siedź w gotówce gdy BTC pod trendem — wyższa jakość per-trade, ochrona w bessie.
    crypto_regime_filter_symbol: str = "BTC/USD"
    crypto_regime_filter_timeframe: str = "1d"
    crypto_regime_filter_ma_period: int = 100  # 2026-10-08: 200→100, żeby risk-on łapał szybciej (bot ma handlować i uczyć się, nie wisieć w gotówce)
    # #2 Re-entry cooldown: po KAŻDYM pełnym wyjściu z symbolu blokuj ponowne
    #    wejście przez N minut (anty-churn). Dotąd cooldown był tylko po stop-lossie.
    reentry_cooldown_min: int = 0
    crypto_reentry_cooldown_min: int = 1440  # 2026-10-19: 180→1440 (24h, wniosek #2) — koniec pętli kup→stop→odkup TEN SAM alt w ciągu godzin (whipsaw zżerał kapitał).
    # #3 Trailing skalowany zmiennością: efektywny trailing = max(bazowy,
    #    vol_trail_mult × zmienność%). Luźniej w zdrowym trendzie, ciaśniej gdy
    #    robi się nerwowo -> mniej przypadkowych wyrzutów niż stały %.
    vol_trail_mult: float = 0.0
    crypto_vol_trail_mult: float = 1.5
    # #4 Cap łącznej ekspozycji: nie wchodź w nowe pozycje, gdy łącznie
    #    zainwestowane >= cap% konta (krypto jest silnie skorelowane -> 5 altów to
    #    jeden zakład; to chroni przed "wszystko czerwone naraz").
    max_total_exposure_pct: float = 0.0
    crypto_max_total_exposure_pct: float = 95.0  # 2026-12-01: 85->95 (grubszy sizing, backtest GRUBO). 2026-11-24 (go-live €120): 50→85. Stare 50% zostawiało €60 z €120 BEZCZYNNIE w gotówce — na małym koncie marnotrawstwo. 85% = €102 w grze, 15% bufor na prowizje/poślizg/min-zlecenie. (Na dużym koncie skorelowanych altów rozważyć powrót niżej — lekcja „all-in w korelację".)
    # #5 Circuit-breaker na serię strat: po N stratnych zamknięciach z rzędu
    #    (venue, licznik z historii) pauza NOWYCH wejść do rolki doby UTC.
    loss_streak_pause: int = 0
    crypto_loss_streak_pause: int = 4
    # #7 Pauza na przegrzaniu (twardsza od de-risku): przy ekstremalnej chciwości
    #    LUB mocno dodatnim fundingu WSTRZYMAJ nowe longi (nie tylko zmniejsz).
    fng_pause_above: float = 0.0
    funding_pause_above_pct: float = 0.0
    crypto_fng_pause_above: float = 93.0
    crypto_funding_pause_above_pct: float = 0.15
    # #8 Wejście na WYBICIE (Donchian): wchodź tylko, gdy cena przebija najwyższy
    #    szczyt z poprzednich N świec (nowe maksimum okna = potwierdzona siła).
    breakout_entry_enabled: bool = False
    breakout_lookback: int = 20
    crypto_breakout_entry_enabled: bool = True  # 2026-10-19: ON (wniosek #5) — wejście tylko na realnym wybiciu (nowe maksimum okna), nie na dowolnym dołku w zjeździe.
    crypto_breakout_lookback: int = 20  # 2026-10-19: 10→20, realne wybicie (nie mikro-szum).
    # #9 Filtr siły trendu (ADX): wchodź tylko gdy ADX(14) >= progu — pomija
    #    martwe, boczne rynki (gdzie trend-following krwawi). 0 = off.
    min_adx: float = 0.0
    crypto_min_adx: float = 20.0  # 2026-10-19: 0→20 (wniosek #5) — wchodzimy tylko przy realnej sile trendu (ADX≥20), nie w płaskim/szumie.
    # #10 Piramidowanie w trendzie: dokładaj do WYGRYWAJĄCEJ pozycji na kolejnych
    #    wybiciach (nigdy nie uśredniaj strat). Dokłada, póki zysk >= min_gain,
    #    cena robi nowe wybicie, a łączna pozycja < pyramid_max_position_pct konta.
    #    Liczba dokładek ograniczona naturalnie sufitem notional (bez stanu w DB).
    pyramid_enabled: bool = False
    pyramid_min_gain_pct: float = 8.0
    pyramid_max_position_pct: float = 25.0
    crypto_pyramid_enabled: bool = True
    crypto_pyramid_min_gain_pct: float = 8.0
    crypto_pyramid_max_position_pct: float = 25.0
    # #6 POTWIERDZENIE WIELU RAM CZASOWYCH (Partia 3): sam sygnał 1h to za mało —
    #    nowe wejście wymaga, by WYŻSZA rama (mtf_timeframe) też była w trendzie
    #    wzrostowym (cena > SMA(mtf_ma_period)). Odfiltrowuje odbicia 1h wbrew
    #    trendowi nadrzędnemu (knife-catching). Fail-open przy braku danych (nie
    #    zamraża bota). 0/off = wyłączone (akcje bez zmian).
    mtf_confirm_enabled: bool = False
    mtf_timeframe: str = "4h"
    mtf_ma_period: int = 50
    crypto_mtf_confirm_enabled: bool = True
    crypto_mtf_timeframe: str = "4h"
    crypto_mtf_ma_period: int = 50
    # ALTSEASON-GATE (Tor 2 / walk-forward): hipoteza z walk-forward — przewaga
    # strategii pojawia się TYLKO w altseasonie, poza nim lepiej trzymać BTC. Gdy
    # włączone, NOWE wejścia w alty (nie-BTC) dozwolone tylko, gdy koszyk altów
    # bije BTC na trailingu altseason_lookback barów (mediana zwrotu altów > zwrot
    # BTC); BTC zawsze dozwolone. Na razie czytane PRZEZ BACKTEST (pomiar, czy
    # pomaga); do żywego silnika wpięte dopiero, jeśli walk-forward to potwierdzi.
    # 0/off = wyłączone (bez zmian).
    altseason_gate_enabled: bool = False
    altseason_lookback: int = 30
    crypto_altseason_gate_enabled: bool = False
    crypto_altseason_lookback: int = 30

    daily_loss_limit_pct: float = 20.0
    # Zacieśnione z 70% -> 25%: tygodniowy 70% to praktycznie brak ochrony małego
    # konta. 25% to realny bezpiecznik: seria złych dni zatrzyma automat, zanim
    # zrobi poważną wyrwę w kapitale.
    weekly_loss_limit_pct: float = 25.0
    # Ostatni bezpiecznik: spadek konta o tyle % OD SZCZYTU (ever-observed, nie
    # od początku dnia/tygodnia) zatrzymuje handel. Łapie powolny, wieloDNIOWY
    # krwotok, który nigdy nie przekracza dziennego/tygodniowego limitu w
    # pojedynczym dniu, ale sumuje się w realną stratę kapitału.
    # Podniesione z 20.0 (2026-07-22) na podstawie backtestu 20-letniego:
    # naturalne obsunięcie tej strategii przy wybranej agresji to ~44%, więc
    # halt 20% ucinałby handel w KAŻDYM normalnym zjeździe i zamrażał stratę
    # zanim rynek zdążył odbić. 45% = bezpiecznik tylko na prawdziwą
    # katastrofę (gorzej niż cokolwiek w 20-letniej historii).
    # KILL-SWITCH DŹWIGNI (#25): halt CAŁEGO konta, gdy gotówka spadnie poniżej
    # −tej kwoty (handel ponad stan / rozjazd z brokerem — sygnatura blowoutu
    # 14-15.10). Mała tolerancja na zaokrąglenia/fee. 0 = wyłączone.
    leverage_halt_cash_usd: float = 1000.0
    max_drawdown_halt_pct: float = 45.0
    # 45 -> 90 (2026-07-22, "zdjąć kaganiec"): Claude może wrzucić dużą część
    # kapitału w jeden setup. Realnym ogranicznikiem rozmiaru zostaje ryzyko
    # per-transakcja (risk_per_trade_pct: strata na stopie <= X% konta) i
    # skalowanie zmiennością -- to pasy bezpieczeństwa, nie kaganiec.
    # UWAGA: prod .env ma MAX_POSITION_PCT=25 -- podnieś tam, żeby weszło.
    max_position_pct: float = 90.0
    # Mechanical exit rules applied to every held position on every poll,
    # without asking Claude: auto-SELL the whole position when it gains
    # >= take_profit_pct or loses >= stop_loss_pct vs its average entry price.
    # This is what actually makes the bot "obraca kapitałem" (rotate capital)
    # instead of just buying and holding. Set take_profit_pct=0 to disable
    # take-profit, stop_loss_pct=0 to disable stop-loss.
    stop_loss_pct: float = 2.0
    # Volatility-scaled (ATR-style) hard stop: instead of a fixed %, the stop
    # distance scales with the ticker's own 1h-return volatility, so it sits
    # OUTSIDE normal noise -- a calm index isn't shaken out on a routine 2%
    # wobble (then missing the bounce), while a wild name (TSLA/crypto) gets a
    # proportionally wider stop. stop% = clamp(mult * volatility_pct_1h,
    # min_pct, max_pct). Set stop_loss_vol_mult=0 to disable and fall back to
    # the fixed stop_loss_pct above.
    stop_loss_vol_mult: float = 6.0
    stop_loss_min_pct: float = 3.0
    stop_loss_max_pct: float = 12.0
    # After a stop-loss cuts a position, block re-buying that same coin for
    # this many minutes -- stops the bot from "piłowanie" (buy top -> stop ->
    # rebuy -> stop) that bleeds a small account dry on fees. 0 = disabled.
    stop_loss_cooldown_minutes: int = 60
    # Exit style for winners:
    #  - trailing_stop_enabled=True (default): let winners run. Once a position
    #    reaches +take_profit_pct it ARMS a trailing stop and is only sold when
    #    price falls trailing_stop_pct below its peak -- so a big trend isn't
    #    capped at +take_profit_pct. take_profit_pct becomes the ARM threshold.
    #  - trailing_stop_enabled=False: fixed take-profit -- sell immediately at
    #    +take_profit_pct.
    # stop_loss_pct is always a hard floor from the entry price, either way.
    take_profit_pct: float = 3.0
    trailing_stop_enabled: bool = True
    trailing_stop_pct: float = 1.5
    # Twardy sufit realizacji zysku: nawet przy włączonym trailingu, gdy pozycja
    # urośnie o >= tyle procent od wejścia, BIERZEMY cały zysk od razu -- żeby
    # mocny ruch nie „odjechał" z powrotem czekając aż trailing się uzbroi. To
    # odpowiedź na "indeks na +X% a nie sprzedany". 0 wyłącza (czysty trailing).
    # 2026-08-05 (właściciel: "nie bój się wychodzić -- jest zysk, a czekasz"):
    # 0 -> 8.0. Mocny ruch (+8% od wejścia) jest KASOWANY od razu, zamiast czekać
    # na uzbrojenie trailingu i ryzykować oddanie zysku. Częściowa realizacja i
    # trailing biorą mniejsze ruchy; ten sufit łapie duże.
    hard_take_profit_pct: float = 6.0
    # Pozycje, których automat NIE otworzył sam (były na koncie wcześniej albo
    # kupione ręcznie) nie mają zapisanej ceny wejścia -> dotąd mechaniczny stop
    # je pomijał (żadnej ochrony). Gdy włączone, taka "adoptowana" pozycja i tak
    # dostaje TRAILING-STOP liczony od najwyższej ceny zaobserwowanej od momentu
    # adopcji (zawsze uzbrojony -- nie ma znanego wejścia, od którego czekać na
    # +R; brak twardego stopa-od-wejścia i częściowej realizacji dla niej).
    protect_adopted_positions: bool = True
    # --- Geometria zysk/ryzyko (Pakiet 1) -----------------------------------
    # After the ATR stop change the reward side stayed fixed (+3% arm, 1.5%
    # trail) while stops widened to 2.5-12% -- an INVERTED risk/reward that cut
    # winners early and let losers run to the stop (the diagnostic showed 0 wins
    # / all exits stop-losses). Couple the reward to the (vol-scaled) stop
    # distance so they stay in proportion: the take-profit ARM sits at
    # stop_dist * reward_risk_ratio and the trailing at stop_dist *
    # trailing_stop_frac. Set reward_risk_ratio=0 to fall back to the fixed
    # take_profit_pct / trailing_stop_pct above.
    reward_risk_ratio: float = 2.0
    trailing_stop_frac: float = 0.6
    # Partial profit-taking: once a position reaches +partial_take_profit_r *
    # stop_dist, sell partial_take_profit_frac of it and let the rest run under
    # the trailing stop. This books a realized WIN (take-profit alone almost
    # never fired) while keeping upside open. Set enabled=False to disable.
    partial_take_profit_enabled: bool = True
    partial_take_profit_frac: float = 0.33
    partial_take_profit_r: float = 1.5
    # DRABINKA TP (Partia 2 / #10): opcjonalny DRUGI szczebel realizacji. Gdy
    # pozycja po pierwszym partialu dobije do +partial_take_profit_r_2 * stop,
    # zabierz jeszcze partial_take_profit_frac_2 z TEGO, co zostało (reszta =
    # runner, biegnie dalej pod trailingiem/ratchetem). 0 = drugi szczebel
    # WYŁĄCZONY (baza/akcje zachowują jeden partial). Wartości dla krypto niżej.
    partial_take_profit_r_2: float = 0.0
    partial_take_profit_frac_2: float = 0.0
    # WYJŚCIE CZASOWE (Partia 2 / #11): pozycja trzymana dłużej niż
    # time_exit_hours, która NIGDZIE nie dotarła (zysk < time_exit_min_gain_pct)
    # to martwy kapitał — tnij ją i zwolnij gotówkę na coś, co realnie się
    # rusza. Odpala tylko, gdy żadne mocniejsze wyjście (stop/trailing/TP/
    # partial) nie zadziałało i po minęciu min-hold. 0h = WYŁĄCZONE (baza/akcje).
    time_exit_hours: float = 0.0
    time_exit_min_gain_pct: float = 0.0
    # --- Anty-churn (Pakiet 2) ----------------------------------------------
    # Hard conviction floor: an automated BUY below this confidence is rejected
    # outright -- cash is a valid position, don't trade a weak edge. 0 disables.
    # Lowered 0.57 -> 0.48 (2026-07-22, owner's call): live decisions showed
    # many "decent but not perfect" setups (0.50-0.62) sitting just under the
    # old floor -- full aggression means catching those, not only the cleanest.
    # 0.40 -> 0.0 (2026-07-22, "zdjąć kaganiec"): próg pewności ZDJĘTY -- to
    # Claude decyduje, czy wejść, nie sztywny próg. Ochrona kapitału zostaje w
    # mechanicznych wyjściach i w ryzyku per-transakcja (risk_per_trade_pct).
    # 2026-08-05 (właściciel: "zwiększ limit wejść, ale progresywnie -- im więcej
    # wejść tym pewniejszy ruch"): to jest BAZOWY próg dla PIERWSZEGO wejścia.
    # Efektywny próg rośnie o progressive_confidence_step za każdą już trzymaną
    # pozycję (patrz niżej), więc luzujemy pułap pozycji, ale każde kolejne
    # wejście musi być coraz mocniejsze. 0.6 -> 0.55 (łatwiejsze pierwsze wejścia).
    # 2026-09-02 (rekomendacja #2, anty-churn): 0.55 -> 0.60. Audyt (363 transakcje,
    # ~30% trafności, edge słabnący 4.89x->3.31x) pokazał ZA DUŻO słabych wejść;
    # podniesiony bazowy próg = mniej, ale mocniejszych wejść. Twardy stop i tak chroni.
    min_buy_confidence: float = 0.60
    # P4 — WEJŚCIA NA MECHANICE (2026-09-11, decyzja właściciela): gdy sygnał
    # mechaniczny (entry_confluence) POTWIERDZA wejście, próg pewności Claude'a
    # ustępuje — mechanika napędza wejścia (67% trafności w shadow-analizie vs
    # 26% selekcji Claude'a), Claude zostaje wetem/kontekstem. Bramka pewności
    # działa dalej tam, gdzie mechanika NIE potwierdza. false = jak dotąd.
    mechanical_entries_enabled: bool = True  # 2026-11-19 („Ruszaj"): ON — gdy mechanika POTWIERDZA konfluencję (≥2/3), nie blokujemy wejścia samą skromną pewnością Claude'a. Nie obniża progu sygnału (score dalej ≥crypto_entry_min_score), tylko zdejmuje weto 0.60. Dowód: 67% trafności mechaniki vs 26% selekcji Claude'a (shadow). Rewert: =False.
    # Progresywny próg wejścia: efektywny próg pewności = min_buy_confidence +
    # progressive_confidence_step * (liczba już trzymanych pozycji), przycięty do
    # progressive_confidence_cap. Dzięki temu bot może otworzyć WIĘCEJ pozycji,
    # ale każda następna wymaga coraz silniejszego sygnału -- pierwsze wejścia
    # tanie, ostatnie tylko na naprawdę pewny ruch. 0 = próg stały (wyłączone).
    progressive_confidence_step: float = 0.03
    progressive_confidence_cap: float = 0.9
    # Cap on NEW automated BUY entries per venue per calendar day -- stops a
    # small account churning on many low-edge entries. 0 disables (bez limitu).
    # 2026-07-29 (właściciel: "zwiększ limit wejść/wyjść"): 2 -> 5. Jeden silnik
    # (POZA SESJĄ wyłączona) obsługuje teraz cały handel, więc luzujemy pułap
    # wejść, żeby Claude mógł realnie rotować portfel w ciągu dnia, a nie siedzieć
    # na 2 wejściach. Ochrona kapitału zostaje w stopach i risk_per_trade_pct.
    # 2026-08-05 (właściciel: "zwiększ limit wejść progresywnie"): 5 -> 8. Sam
    # pułap luźniejszy, ale realnym ogranicznikiem jest teraz PROGRESYWNY próg
    # pewności (progressive_confidence_step) -- kolejne wejścia w dniu wymagają
    # coraz mocniejszego sygnału, więc 8 to sufit dla naprawdę dobrych dni.
    max_new_positions_per_day: int = 8
    # Minimum holding time (minutes) before a NON-stop mechanical exit (trailing
    # / take-profit / partial) may fire. The hard stop-loss is ALWAYS allowed.
    # Kills in-and-out round trips that only pay the spread. 0 disables (bez limitu wyjść).
    # 2026-07-29 (właściciel: "zwiększ limit wejść/wyjść"): 1440 (1 dzień) -> 240 (4h).
    # 2026-08-04 (dane: 22 zamknięcia/tydzień, trafność 14% -- to CHURN, nie
    # trzymanie pozycji): 240 -> 2880 (2 dni). "Strategia pozycyjna" z 4h min-hold
    # to nie strategia pozycyjna -- pozwalała zamykać tego samego dnia i mieliła
    # kapitał na spreadzie. 2 dni wymuszają realne trzymanie; twardy stop-loss i
    # tak zawsze chroni, więc złej pozycji nie trzymamy w nieskończoność.
    min_hold_minutes: int = 2880
    # Furtka na REALIZACJĘ ZYSKU w oknie min-hold: jeśli pozycja jest na plusie o
    # >= tyle % od wejścia, wyjścia zysk-owe (take-profit / częściowe / trailing)
    # MOGĄ zadziałać nawet przed upływem min_hold. To odpowiedź na "kupuje, jest
    # zysk, a zamiast sprzedać czeka dłużej": anty-churn (min_hold) trzyma tylko
    # pozycje blisko zera/na małym minusie, a realny zysk bierzemy od razu.
    # Twardy stop-loss i tak zawsze działa. 0 = furtka wyłączona (min_hold trzyma
    # wszystko poza stopem).
    min_hold_profit_bypass_pct: float = 3.0
    # --- Filtr konfluencji wejść (Tier 1: przewaga wejścia) -----------------
    # Entry edge (win rate) is the FIRST-ORDER driver of profit -- exit geometry
    # is second-order -- so a BUY must clear a transparent confluence of trend +
    # momentum + RSI before it commits capital (trading WITH the trend avoids
    # knife-catching and lifts the win rate). Score is 0-3 over {SMA50>SMA200,
    # MACD bullish, RSI in a healthy/momentum zone}; a BUY needs >= entry_min_score.
    # A 6-year backtest showed an earlier RSI-overbought VETO made results worse
    # (fewer entries, lower expectancy) -- it filtered out continuation entries
    # into exactly the strong multi-month trends this strategy needs to catch,
    # since persistently high RSI in a genuine trend is normal, not exhaustion.
    # Removed: RSI now only ever adds to the score. entry_filter_enabled=False
    # disables the whole filter.
    # 2026-07-22 (owner's call, "wywalamy kalkulator, budujemy AI toola"):
    # WYŁĄCZONE. Mechaniczne sito wejścia mogło tylko ODEJMOWAĆ okazje Claude,
    # nigdy dodać -- patrzyło na te same świece co kalkulator, więc nakładało
    # sufit na przewagę AI. Konfluencja techniczna trafia teraz do Claude jako
    # DORADCZY input w prompt (market_data.technical), a nie twarde weto:
    # decyduje AI, czytając też newsy/sentyment, których sito nie widzi. Szelki
    # RYZYKA (stop/trailing/sizing/halt/cooldown) zostają mechaniczne -- to nie
    # sito sygnału, to ochrona kapitału.
    entry_filter_enabled: bool = True
    # 2-of-3 proved too strict in a choppy/mixed market: 5 days of live data
    # showed ZERO autonomous BUY on either venue despite real intraday swings --
    # not because entries were rejected (rejection log was empty), but because
    # Claude's own system prompt describes this gate, so it self-censored any
    # candidate it expected to fail 2-of-3 confluence. Lowered to 1-of-3 so a
    # single clear signal (fresh RSI bounce, a MACD cross, trend alignment) is
    # enough to clear -- catches smaller, more frequent moves, not just clean
    # multi-signal trends. Trade-off: more attempts also means more spread/
    # slippage cost and more chances to be wrong, not free money.
    entry_min_score: int = 1
    # 2026-10-14: KONIEC force-trade. 0 (force-trade) doprowadził do blowoutu —
    # szybka rotacja 24/7 bez selekcji zlewarowała konto na ujemną gotówkę (−$117k)
    # i zdusiła je bezpiecznikiem. Wracamy do 1 = wejście wymaga ≥1 realnego sygnału
    # konfluencji (RSI/MACD/SMA), więc auto-deploy przestaje mielić wszystko jak leci.
    # Razem z anty-lewarowym guardem w _run_auto_deploy (licznik netto wydanej
    # gotówki) — wejścia selektywne i niezlewarowane. Wybór właściciela.
    crypto_entry_min_score: int = 2  # 2026-10-19: 1→2 (wniosek #5) — wymagamy ≥2/3 konfluencji (RSI/MACD/SMA), koniec handlu szumem.
    # WEJŚCIE KONTRARIAŃSKIE (#1, do BACKTESTU — domyślnie OFF, żywy bot bez zmian).
    # Hipoteza: obecna konfluencja DODAJE punkt za RSI>=45, więc kupuje momentum RÓWNIEŻ
    # przy wykupieniu (RSI 75-88 = szczyt) -> na żywo 8% trafności (kupno górek). Wariant
    # kontrariański: punkt RSI tylko w strefie COFNIĘCIA [min,max] i TWARDE weto, gdy RSI
    # > max (nie gonimy szczytu). Włączany env CONTRARIAN_ENTRY_ENABLED=true na backteście.
    contrarian_entry_enabled: bool = False
    # 2026-11-26: WŁĄCZONE na podstawie backtestu (2 lata danych Krakena, dzienne, 14 par
    # EUR, ta sama mechanika wejść/wyjść): kontrarian vs momentum = trafność 65% vs 51%,
    # expectancy +0.38R vs −0.07R, zwrot +23% vs −22%, maxDD 7.6% vs 38%. Momentum kupował
    # RÓWNIEŻ wykupienie (RSI 75-88 = szczyt) -> 8% trafności na żywo. Caveat: próbka 2 lata/
    # ~26 zamknięć (nie 6 lat/50), świece dzienne jako proxy — obserwujemy żywy wynik; rewert
    # = False. Downside ograniczony podłogą konta (#4, €100).
    crypto_contrarian_entry_enabled: bool = True
    contrarian_rsi_min: float = 40.0
    contrarian_rsi_max: float = 65.0
    # --- Ilościowa auto-degradacja setupów (Tier 1) -------------------------
    # Once a ticker has >= auto_demote_min_trades CLOSED trades on a venue with
    # negative realized P&L and a sub-par win rate, block opening fresh
    # positions in it -- stop repeating a setup the data says doesn't work.
    # 2026-07-22 ("zdjąć kaganiec"): WYŁĄCZONE jako twarda blokada -- Claude i tak
    # WIDZI ten bilans w your_performance.per_symbol_stats i playbook każe unikać
    # powtarzalnych strat, więc to jego decyzja, nie sztywne weto silnika.
    auto_demote_enabled: bool = False
    auto_demote_min_trades: int = 5
    auto_demote_win_rate_floor: float = 40.0
    # Krypto — auto-degradacja: HISTORIA → była WYŁĄCZONA, bo na żywym stanie
    # banowała 6/7 uniwersum (LTC 0W/5L, DOGE/AVAX/LINK/ETH/SOL) po ~5 trejdach z
    # churnu — wyrok z „małej próbki" zamrażał cały rynek i głodził naukę. STAN
    # OBECNY (2026-10-23, wniosek #4): WŁĄCZONA, ale z WYSOKIM progiem — paruj
    # chronicznego przegranego dopiero po ~20 zamknięciach (nie po 5). Noga akcji
    # nietknięta (osobny override).
    crypto_auto_demote_enabled: bool = True
    crypto_auto_demote_min_trades: int = 20
    # --- Ochrona przewagi: koszty / churn / koncentracja (Tier 2) -----------
    # Cap on concurrently-held positions per venue. The whitelist is heavily
    # correlated (tech beta), so many open names are really ONE bet -- this
    # bounds that concentration. 0 disables (bez limitu).
    # Ustawione na 4 (2026-07-22) z backtestu 20-letniego: w KAŻDYM przemiataniu
    # ryzyka 4 pozycje biją 6 i 8 na zwrocie ORAZ Calmarze. Whitelist jest mocno
    # skorelowany (tech beta), więc 8 otwartych nazw to w praktyce jeden zakład z
    # gorszym wyborem -- skupienie kapitału w 4 najlepszych setupach wygrywa.
    # 4 -> 0 (2026-07-22, "zdjąć kaganiec"): limit równoczesnych pozycji ZDJĘTY
    # -- Claude sam dobiera koncentrację. UWAGA: backtest 20-letni faworyzował
    # skupienie (4 > 6 > 8) i playbook uczy "wiele nazw tech = jeden zakład",
    # więc Claude ma wiedzę, by nie rozdrabniać -- ale decyzja jest jego.
    # 2026-07-29 (właściciel: "zwiększ limit wejść/wyjść"): 4 -> 8. Jeden silnik
    # obsługuje cały portfel, więc dajemy Claude więcej miejsca na równoległe
    # pozycje/rotację; skupienie w najlepszych setupach zostaje jego decyzją.
    # 2026-08-05 (właściciel: "zwiększ limit progresywnie"): 8 -> 12. Wyższy sufit
    # równoczesnych pozycji, ale progresywny próg pewności sprawia, że ostatnie
    # sloty wypełnią się TYLKO przy naprawdę mocnych sygnałach -- skupienie na
    # jakości utrzymane przez próg, nie przez sztywny mały limit.
    max_concurrent_positions: int = 12
    # Wide-spread / thinner names (inverse ETFs, small caps, sector/bond ETFs):
    # every round trip pays more spread, so their edge must be larger. Haircut
    # their BUY size by high_spread_size_scale (1.0 = no haircut).
    high_spread_symbols: str = "SH,PSQ,IWM,XLE,TLT,SLV,EEM,EFA,XLU,XLP,XLI"
    high_spread_size_scale: float = 0.6
    # MODEL POŚLIZGU W BACKTEŚCIE (R22, meta-analiza 2026-11-09): każdy fill płaci
    # `backtest_slippage_bps` bps w złą stronę (BUY drożej, SELL taniej). Bez tego
    # backtest ZAWYŻA wynik, udając, że własne zlecenie nie rusza książki — a na
    # cienkiej giełdzie rusza. Dotyczy TYLKO backtestu/walk-forward (nie żywego
    # handlu). 15 bps/strona = konserwatywnie dla płynnych par; cienkie są gorsze.
    backtest_slippage_bps: float = 15.0
    # --- Zlecenia z limitem na nazwach o szerokim spreadzie (rekomendacja B) ---
    # Na cieńszych/szerokospreadowych nazwach market-order potrafi wejść po gorszej
    # cenie (poślizg zjada przewagę zanim rynek się ruszy). Gdy włączone, KUPNO
    # takiej nazwy (z high_spread_symbols) idzie jako „marketable LIMIT": cena z
    # buforem regular_limit_buffer_pct% NAD ostatnią (wypełnia się od razu jak
    # market, ale z SUFITEM ceny -- chroni przed złym printem). Ograniczenia
    # Alpaca: LIMIT wymaga CAŁYCH akcji, więc używamy go TYLKO gdy zamierzony
    # kawałek (slice) starcza na >=1 sztukę; inaczej spada na zwykły market/ułamki
    # (małe konto dalej może kupować drogie nazwy ułamkowo). SPRZEDAŻ zostaje
    # zawsze rynkowa -- nigdy nie ryzykujemy zablokowanego wyjścia dla oszczędności
    # na spreadzie. OFF => wszystko market jak dotąd.
    regular_marketable_limit_enabled: bool = True
    regular_limit_buffer_pct: float = 0.3
    # --- Sizing oparty na ryzyku + reżim rynku (Pakiet 3) -------------------
    # Risk-based position cap: size a BUY so that hitting its stop costs at most
    # risk_per_trade_pct of the WHOLE account (position_value * stop_dist =
    # risk). Composed as a CAP with Claude's request and max_position_pct (only
    # ever shrinks), so a wide-stop name automatically gets a smaller slice.
    # 0 disables (falls back to the volatility-scaled sizing only).
    risk_per_trade_pct: float = 3.0          # z 1.8 (2026-07-22): duzy udzial kapitalu na mocny setup
    # Market-regime gate: in a risk-off regime (benchmark below its long trend +
    # elevated VIX / falling tape) only defensive/inverse names may be bought;
    # everything else is forced to HOLD. The regime is ALWAYS passed to Claude
    # as context regardless. Set regime_gate_enabled=False to keep the context
    # signal but drop the hard block.
    # Adaptacyjne ryzyko: oba silniki SAME skalują agresję wg reżimu rynku
    # (patrz adaptive_risk.py) -- agresywnie w trendzie sprzyjającym, ostrożnie
    # w defensywie. Gdy włączone, zastępuje sztywną bramkę risk-off płynnym
    # zjazdem parametrów (silnik dalej handluje, tylko konserwatywnie), więc
    # regime_gate_enabled / crypto_regime_gate_enabled są wtedy pomijane.
    adaptive_risk_enabled: bool = False

    regime_gate_enabled: bool = True
    regime_vix_risk_off: float = 25.0
    defensive_symbols: str = "GLD,TLT"
    # --- POZA SESJĄ: regime read ---------------------------------------------
    # The extended-hours leg trades the SAME US market as the regular session
    # (just pre-/after-market), so it reads the SAME equity regime (SPY trend +
    # VIX) rather than a separate benchmark. In risk-off the gate blocks new
    # longs; cash is the defensive position. Set extended_regime_gate_enabled=
    # False to keep the signal as context but drop the hard block.
    extended_regime_gate_enabled: bool = True
    extended_defensive_symbols: str = ""
    # --- Auto-blacklist po serii stop-lossów (Pakiet 4) ---------------------
    # If a ticker stop-losses auto_blacklist_stop_count times within
    # auto_blacklist_window_hours, quarantine it: block re-buying for
    # auto_blacklist_hours (a long cooldown) -- a setup that keeps failing is
    # parked instead of retried. Set auto_blacklist_stop_count=0 to disable.
    auto_blacklist_stop_count: int = 3
    auto_blacklist_window_hours: int = 24
    auto_blacklist_hours: int = 48
    # Krypto — auto-blacklist WYŁĄCZONY (0): w fazie zbierania próbki churn łatwo
    # zbija altowi 3 stopy/24h i wypychałby go na 48h, parkując kapitał i głodząc
    # naukę. Zostaje 60-min cooldown po stopie i 180-min reentry (hamulce anty-
    # whipsaw). Noga akcji nietknięta (osobny override). Reversible: ustaw >0.
    crypto_auto_blacklist_stop_count: int = 0
    # Send an email the moment any trade executes (BUY/SELL, incl. TP/SL exits).
    # Uses the same SMTP config as the daily report; silently skipped if SMTP
    # isn't configured. DOMYŚLNIE WYŁĄCZONE -- właściciel chce tylko jeden
    # zbiorczy raport dziennie, a nie mail przy każdej transakcji (24/7 krypto
    # generowałoby ich lawinę). Włącz ustawiając TRADE_ALERTS_ENABLED=true.
    trade_alerts_enabled: bool = False
    # CURATED, FOCUSED universe (trimmed from a 30-ticker list): a wide roster
    # spread attention and Claude's context thin without adding real edge --
    # fewer, deeper-liquidity names is easier to trade well AND cheaper (less
    # market data + fewer tokens per cycle). Kept:
    #  - Core index/beta: SPY, QQQ (deepest liquidity, tightest spreads)
    #  - Mega-cap trend leaders: AAPL, MSFT, NVDA, AMZN, GOOGL, META, TSLA --
    #    the most liquid single names with the cleanest trends, so the mechanical
    #    filter has a real bench to rotate into without correlated noise.
    #  - Defensive/inverse (kept in sync with defensive_symbols below): GLD
    #    (gold), TLT (long bonds), SH (inverse S&P, 1x -- not 3x-leveraged, so
    #    downside stays bounded like any long position).
    # Roster changes are safe: check_take_profit_stop_loss() force-closes any
    # held position whose symbol is no longer on this list, so trimming/adding
    # names never orphans a position.
    # 2026-09-02 (rekomendacja #1): rozszerzone do ~17 GŁĘBOKO PŁYNNYCH nazw
    # (mega-capy + core ETF) i przejście na uniwersum STATYCZNE (dynamic OFF).
    # Audyt pokazał, że największe przecieki (JAZZ, NDSN, ROST) przyszły z
    # dynamicznego skanu newsów -- to loteria, nie przewaga. Ciasna, płynna lista
    # = węższe spready, tańsze cykle (mniej danych/tokenów) i brak śmieciowych nazw.
    trading_whitelist: str = (
        "SPY,QQQ,AAPL,MSFT,NVDA,AMZN,GOOGL,META,AVGO,NFLX,COST,JPM,V,LLY,SMH,GLD,TLT"
    )

    # --- Dynamiczne uniwersum: whitelista przestaje być klatką ----------------
    # 2026-07-22 (decyzja właściciela): "whitelista zbędna -- Claude patrzy na
    # dane/newsy i decyduje". Gdy ON (tylko noga SESJA/alpaca), silnik co cykl
    # buduje uniwersum kandydatów = TRZYMANE pozycje ∪ nazwy TRENDUJĄCE W NEWSACH
    # (Alpaca News) ∪ trading_whitelist (jako SEED, nie klatka). Trzymane i seed
    # są zawsze w środku (nie osierocamy pozycji), świeże nazwy z newsów są
    # walidowane przez Alpaca assets (tradable+active) ZANIM trafią do handlu --
    # to twardy pas bezpieczeństwa przeciw śmieciowym/halucynowanym tickerom.
    # OFF -> zachowanie jak dotąd (stała trading_whitelist). Noga POZA SESJĄ ma
    # twarde ograniczenie całych tanich akcji, więc trzyma swoją kuratorską listę.
    # 2026-09-02 (rekomendacja #1): WYŁĄCZONE. Dynamiczny skan newsów wciągał
    # śmieciowe pojedyncze nazwy (JAZZ, NDSN, ROST -- największe przecieki audytu)
    # bez realnej przewagi. Bot gra teraz WYŁĄCZNIE ciasną, płynną trading_whitelist.
    # UWAGA: pozycje trzymane w nazwach spoza whitelisty zostaną domknięte
    # (force-close) przy najbliższym cyklu -- to zamierzone (wyjście ze śmieci).
    dynamic_universe_enabled: bool = False
    universe_max_symbols: int = 24
    # Nazwy WYKLUCZANE z dynamicznego uniwersum niezależnie od newsów: lewarowane
    # i odwrotne ETP (dzienny rebalans -> zabójcze na dłuższym trzymaniu), których
    # mechaniczny stop i tak nie ochroni sensownie na małym koncie.
    symbol_blacklist: str = (
        # Lewarowane / odwrotne ETP.
        "TQQQ,SQQQ,SOXL,SOXS,TNA,TZA,SPXL,SPXS,UPRO,SPXU,UDOW,SDOW,TMF,TMV,"
        "LABU,LABD,YINN,YANG,NUGT,DUST,JNUG,JDST,BOIL,KOLD,UVXY,SVXY,VIXY,UVIX,SVIX,"
        # 2026-07-28: strukturalni przegrani z live (churn, ujemna trafność):
        # SH (short S&P), sektorowe ETF-y mielone w kółko.
        "SH,XLE,XLU,XLF,XLP,XLI,"
        # 2026-08-10: SLV (srebro) — poza tezą tech-owego bota, największy
        # przeciek w audycie; wyrzucone, żeby nie wracało z dynamicznego universe.
        "SLV,"
        # 2026-09-02 (rekomendacja #1): śmieciowe pojedyncze nazwy z dynamicznego
        # skanu newsów, które w audycie tylko traciły (JAZZ -$4.31, NDSN, ROST).
        # Zostają na czarnej liście, gdyby ktoś kiedyś włączył dynamic universe.
        "JAZZ,NDSN,ROST"
    )
    # Benchmark the whole strategy against simply buying and holding this
    # ticker -- if the bot can't beat holding SPY, it isn't earning its
    # complexity. Drives the dashboard scorecard and is fed back to Claude.
    benchmark_symbol: str = "SPY"
    # Volatility-aware position sizing: Claude's requested size_pct is scaled
    # DOWN for tickers more volatile than this reference (so a wild name like
    # MSTR can't dominate P&L), never scaled up. Expressed as a per-bar
    # per-bar return standard deviation in %, so it MUST be recalibrated
    # whenever signal_timeframe changes -- it's currently set for "1h" bars
    # (~0.6 is a typical broad-index hour; was 1.5 for a daily bar, ~2.55x
    # bigger per sqrt-time scaling over ~6.5 session-hours/day). Set 0 to
    # disable vol-scaling entirely.
    volatility_reference_pct: float = 0.6
    # Never let vol-scaling shrink a position below this fraction of what
    # Claude asked for -- otherwise a very volatile name gets sized to dust.
    volatility_min_scale: float = 0.35
    # #12 SIZING WG KORELACJI (Partia 4): alty krypto są mocno skorelowane z BTC —
    #     N otwartych longów alt to w praktyce JEDEN lewarowany zakład na BTC.
    #     Dlatego KAŻDA kolejna otwarta pozycja zmniejsza rozmiar NASTĘPNEGO wejścia
    #     (×mult^liczba_otwartych): 1. pełna, 2. ×0.85, 3. ×0.72... To tłumi „all-in
    #     w jedną korelację". 1.0 = wyłączone (akcje bez zmian). Podłoga jak przy vol.
    correlation_sizing_enabled: bool = False
    correlation_size_mult: float = 1.0
    crypto_correlation_sizing_enabled: bool = False  # 2026-11-24 (konto €120): OFF. Mnożnik 0.85^N ścinał już-malutkie pozycje poniżej min. zlecenia (to on dobił ATOM do €3.81). Przy 3-4 pozycjach dywersyfikacja korelacyjna i tak niemożliwa — lepiej WYKONALNE pozycje niż dust. Wrócić do ON przy większym koncie (szerszy portfel).
    crypto_correlation_size_mult: float = 0.85
    # #14 COOL-OFF PO STRATNYM DNIU (Partia 4): gdy WCZORAJ (UTC) zrealizowany wynik
    #     krypto był ≤ −cooloff_after_loss_day_pct% konta, DZIŚ nowe wejścia idą
    #     mniejsze (×cooloff_size_mult) — chłodzimy się po złym dniu zamiast
    #     odgrywać. Łagodniejsze od twardej pauzy (dane nadal płyną = nauka).
    #     0% = wyłączone (akcje bez zmian).
    cooloff_after_loss_day_pct: float = 0.0
    cooloff_size_mult: float = 0.5
    crypto_cooloff_after_loss_day_pct: float = 5.0
    crypto_cooloff_size_mult: float = 0.5
    # PODŁOGA SKUMULOWANEGO DE-RISKU (audyt Partia 5): mnożniki #4/5/#12/#14 się
    # MNOŻĄ, więc w pesymistycznym zbiegu zbiłyby potwierdzony setup do pyłu
    # (działa przeciw zarabianiu). Łączny de-risk nie schodzi poniżej tej frakcji
    # docelowego rozmiaru. 0 = bez podłogi (akcje bez zmian).
    entry_size_floor_frac: float = 0.0
    crypto_entry_size_floor_frac: float = 0.25

    # Timeframe świec, z których liczone są sygnały wejścia (trend SMA50/200,
    # MACD, RSI) i skala zmienności stopa. Był "1d" (dowiedziona backtestem
    # przewaga, ale niewrażliwa na dzienne wahnięcia -- 5 dni bez ŻADNEGO
    # autonomicznego wejścia mimo realnych ruchów rynku). Świadomie skrócone na
    # "1h" (2026-07-21, decyzja właściciela): SMA50/200 liczone na 200
    # godzinach, MACD/RSI też godzinowe -- łapie mniejsze, częstsze ruchy w
    # ciągu dnia. To teren NIEzwalidowany backtestem na tym interwale -- więcej
    # transakcji, ale i więcej szumu/kosztu spreadu; obserwuj wyniki.
    signal_timeframe: str = "1d"

    # Akcje US: poll co 15 min (zrównany z nogą POZA SESJĄ, 2026-07-22) -- na
    # sygnale 1h (LIVE) szybszy puls łapie wejścia/wyjścia bliżej ruchu ceny.
    # Sam poll nie pali budżetu: pełna analiza Claude i tak jest bramkowana
    # wyzwalaczem (ruch >= price_move_trigger_pct lub heartbeat), a mechaniczne
    # stopy/take-profity liczą się co poll niezależnie od Claude.
    # 2026-07-22: 15 -> 5 min (decyzja właściciela). PM-mode Claude ma prowadzić
    # cały portfel często i w miarę agresywnie -- szybszy puls łapie okazje i
    # rotacje bliżej ruchu; koszt świadomie zaakceptowany ("nawet za cenę
    # tokenów"). Martwy tik i tak jest tani (pełna analiza dalej bramkowana
    # wyzwalaczem), a budżet miesięczny podniesiony niżej.
    poll_interval_minutes: int = 30
    # 3.0 -> 1.5 (2026-07-22): niższy próg budzi Claude częściej na realnym ruchu.
    # 2026-08-04: 1.5 -> 3.0. Budzenie na 1.5% skłaniało Claude do REAKTYWNEJ
    # sprzedaży na szumie (47 SELL w 300 decyzji) -> churn i 14% trafności. Wyższy
    # próg = mniej reaktywnego mielenia, pozycje mają czas zadziałać, a przy okazji
    # spada koszt tokenów (był ~$40/mies -- za dużo jak na to konto).
    price_move_trigger_pct: float = 3.0
    # Heartbeat: force a full Claude analysis at least this often during
    # tradable hours, even when no price crossed the trigger threshold --
    # otherwise the bot only ever looks at the market on spikes and can sit
    # idle through an entire quiet session. 0 disables the heartbeat.
    # 120 -> 30 (2026-07-22): PM-mode gra często, więc heartbeat co 30 min daje
    # regularny pełny przegląd portfela nawet bez ostrego ruchu.
    full_analysis_every_minutes: int = 0
    # --- Oszczędność Claude (rekomendacja #3): minimalny odstęp re-analizy -----
    # Nawet gdy zadziała wyzwalacz ruchu (>= price_move_trigger_pct), NIE pytamy
    # Claude częściej niż co tyle minut -- nazwa oscylująca wokół +/-3% potrafiła
    # budzić (płatną) analizę co poll. Mechaniczne wyjścia (stop/trailing) biegną
    # co poll NIEZALEŻNIE od tego, więc otwarte pozycje są chronione tak samo.
    # Wyjątki, które ZAWSZE przechodzą (nie są dławione): świeży news per-ticker
    # (NEWS_EVENT) i ręczne „Wymuś analizę" (force). 0 = wyłączone (jak dotąd).
    claude_min_reanalysis_minutes: int = 20
    # US stocks/ETFs trade the regular session only (9:30-16:00 ET). Pre-market
    # and after-hours were removed: on a small account a position slice is
    # smaller than one whole share (extended hours reject fractional/notional
    # orders), so they could never actually buy or exit -- overnight coverage
    # is handled by the separate 24/7 crypto venue instead.
    # Earnings-gap guard: the mechanical stop-loss CANNOT protect against an
    # overnight earnings gap (price jumps straight through the stop). So block
    # opening a NEW position in a ticker reporting within this many days.
    # SELL/HOLD stay allowed; 0 disables the guard. Only acts on KNOWN
    # upcoming earnings -- a calendar-lookup failure never blocks trading.
    earnings_blackout_days: int = 2

    # Set this to match what you've actually loaded on console.anthropic.com so
    # the dashboard's "pozostało ~$X" reads as a real (estimated) remaining
    # balance. The hard pause (claude_pause_trading_at_budget) is a REDUNDANT
    # small-account safety: your real console credit is the true limit -- when it
    # runs out the API errors and the scheduled cycle skips gracefully (never
    # crashes), so this cap only guards against a runaway loop, not real spend.
    # 50 -> 150 (2026-07-22): poll co 5 min + PM-mode = więcej (tanich, Sonnet)
    # wywołań, świadomie zaakceptowanych przez właściciela. Wyższy sufit, żeby
    # twardy bezpiecznik nie wstrzymał handlu w środku miesiąca. UWAGA: jeśli w
    # prod .env jest CLAUDE_MONTHLY_BUDGET_USD, to ONO nadpisuje tę wartość --
    # trzeba podnieść też tam.
    claude_monthly_budget_usd: float = 150.0
    claude_budget_alert_threshold_pct: float = 80.0
    # Proaktywny alarm push, gdy ZOSTAŁO <= tyle % budżetu tokenów (właściciel:
    # "reaguj jak będzie 10% left"). Odpala się raz na miesiąc przy zejściu do
    # progu, i drugi raz przy $0 (halt). Re-arm po resecie miesiąca lub gdy
    # podniesiesz budżet/dosypiesz (zostało znów > progu).
    claude_low_budget_alert_pct: float = 10.0

    # Finnhub API key (free tier: https://finnhub.io) -- an OPTIONAL, reliable,
    # keyed primary news source. Unlike the free RSS feeds it isn't UA/IP-blocked
    # on datacenter hosts, so it guarantees Claude sees market + per-ticker
    # company news even when outlets like CNBC/Barron's/Reddit reject the server.
    # Empty -> the news layer runs on RSS only, exactly as before (graceful).
    finnhub_api_key: str = ""

    # Alpha Vantage API key (free: https://www.alphavantage.co) -- a keyed
    # NEWS_SENTIMENT source that returns headlines WITH a computed sentiment
    # score/label per ticker. Free tier is rate-capped (~25 calls/day), so it's
    # used as a LIGHT, TTL-cached general-market-sentiment source (see
    # news_client._ALPHA_VANTAGE_TTL_S), not per-ticker-per-cycle. Empty -> the
    # source is simply skipped. This is qualitative colour the mechanical filter
    # can't compute -- exactly the AI-edge input, not another calculator metric.
    alpha_vantage_api_key: str = ""

    # NewsAPI.org (free/dev tier: ~100 calls/day, https://newsapi.org) -- broad
    # business/market headlines. TTL-cached general source (see news_client) so
    # the 5-min cycle stays well under the daily cap. Empty -> skipped.
    newsapi_api_key: str = ""

    # --- Blackout newsów: brak danych = wstrzymaj NOWE wejścia + alarm --------
    # Claude to narzędzie AI karmione newsami; jeśli feedy padną, decyzja byłaby
    # ślepa. Gdy w wyzwolonym cyklu liczba nagłówków spadnie poniżej progu,
    # silnik NIE otwiera nowych pozycji (zwraca HOLD) i wysyła alarm push. WAŻNE:
    # to blokuje tylko NOWE wejścia -- mechaniczne wyjścia (stop/trailing) i tak
    # biegną co poll, żeby chronić otwarte pozycje mimo braku newsów.
    news_blackout_halt_enabled: bool = True
    news_min_headlines: int = 3
    # Ile minut wyciszenia między kolejnymi alarmami o blackoutcie (żeby nie
    # spamować telefonu co cykl, gdy feedy są długo w dół).
    news_blackout_alarm_cooldown_minutes: int = 30

    # SerpAPI Google News (free tier: ~100 searches/MONTH, https://serpapi.com)
    # -- a Google-News search proxy. The monthly cap is tight, so it sits behind
    # a LONG TTL cache (news_client._SERPAPI_TTL_S) and is a light general source
    # only. Empty -> skipped.
    serpapi_api_key: str = ""

    # Anthropic Admin API key (sk-ant-admin..., Console -> Settings -> Admin keys)
    # -- OPCJONALNY. Gdy ustawiony, dashboard pokazuje REALNY (autorytatywny)
    # koszt i liczbę tokenów month-to-date prosto od Anthropic (Cost/Usage
    # Report), zamiast tylko lokalnego szacunku budget_tracker. Pusty -> UI
    # spada na lokalny szacunek (nadal live, liczony z realnego usage per call).
    anthropic_admin_api_key: str = ""

    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from_email: str = ""
    # Adresat raportu/alertu e-mail. PUSTE domyślnie -- nie zaszywamy cudzego
    # adresu w kodzie (to repo i prywatność). Ustaw REPORT_RECIPIENT_EMAIL w .env;
    # bez tego wysyłka maili jest po prostu pomijana (patrz email_reporter).
    report_recipient_email: str = ""
    # Godzina codziennego podsumowania PUSH (nie maila -- patrz push_notifier.
    # send_daily_summary_push / scheduler._report_job).
    report_hour: int = 8
    report_minute: int = 0
    report_timezone: str = "Europe/Warsaw"

    # Auto-odkrywanie źródeł newsów: raz dziennie job próbnie sięga do puli
    # kandydatów (news_client.CANDIDATE_FEEDS) i dopisuje do ~news_discovery_max_ratio
    # (10%) NOWYCH, OSIĄGALNYCH z serwera feedów. Zablokowane odpadają. Odkryte
    # źródła są trwałe (DB) i dołączają do RSS_FEEDS bez redeployu.
    news_discovery_enabled: bool = True
    news_discovery_max_ratio: float = 0.10
    news_discovery_hour: int = 11

    # Statystyki (skuteczność/edge) liczymy DOMYŚLNIE od OSTATNIEJ ZMIANY STRATEGII,
    # nie od zawsze — żeby stara epoka nie zaniżała obrazu. Ta data to moment wejścia
    # w życie „Dokręć realizację zysku" (hard TP 8→6%, furtka 4→3%, SLV out) —
    # commit 2026-08-10 20:11 UTC, po zamknięciu rynku, więc realnie od 11.08.
    # Krypto i noga POZA SESJĄ (venue!=alpaca) są dodatkowo odfiltrowane w kodzie.
    # SystemState.stats_epoch (ręczny reset) nadpisuje tę datę, gdy ustawione.
    stats_epoch_default: str = "2026-08-10T20:11:29+00:00"
    # KRYPTO — osobny start pomiaru OBECNEJ strategii. Blowout dźwigniowy z
    # 14-15.10.2026 (błąd operacyjny, już naprawiony: anty-lewar + sufit notional)
    # zrobił ~−$113k i zatruwał scorecard/werdykt krypto. Pełna historia ZOSTAJE
    # w logu/trades — tylko trafność/werdykt/bilans monet liczą się od tej daty
    # (nie niszczymy danych). Ręczny stats_epoch (mark-epoch) ma pierwszeństwo.
    #
    # 2026-11-11: po uzgodnieniu ksiąg z brokerem (re-sync phantomów HYPE itd.,
    # residual→$0) przesuwamy epokę na PO resyncu. To odpowiednik „mark-epoch"
    # zrobiony configiem (właściciel kliknął wycenę+odblokuj; ten krok domyka
    # pomiar). Scorecard mierzy teraz WYŁĄCZNIE czysty silnik mechaniczny (LLM
    # off) od tego punktu — bez 9 starych strat i bez syntetycznych sprzedaży
    # phantomów z re-synca. Stare dane dalej są w trades.json/audycie.
    crypto_stats_epoch_default: str = "2026-11-11T09:30:00+00:00"

    # SIZING WAŻONY PRZEKONANIEM (Scenariusz A, 2026-08-18, na odpowiedzialność
    # właściciela): mocny sygnał (wysoka pewność) dostaje większą pozycję — do
    # conviction_size_max_mult× — żeby uruchomić leżącą gotówkę i realnie grać na
    # przewadze. TWARDY SUFIT: żadna pojedyncza transakcja nie ryzykuje więcej niż
    # conviction_max_risk_per_trade_pct% konta (blow-up protection). Mnożnik rośnie
    # liniowo od 1,0 przy progu wejścia (min_buy_confidence) do max przy pełnej
    # pewności (progressive_confidence_cap). OFF => zachowanie jak dotąd (1,0).
    conviction_sizing_enabled: bool = True
    conviction_size_max_mult: float = 2.0
    conviction_max_risk_per_trade_pct: float = 6.0
    # OPUS KONTROLER (P1): env-seed dla codziennego stratega Opusa. Gdy true, przy
    # starcie WŁĄCZA kontroler — ale tylko dopóki właściciel nie przełączy go
    # ręcznie (wtedy jego wybór, w tym kill-switch, wygrywa nad env na stałe).
    opus_controller_enabled: bool = False
    # P15 — alert bezczynności: powiadom, gdy brak nowych wejść przez tyle dni
    # albo gdy wolna gotówka przekracza ten % konta (cisza jako sygnał).
    idle_alert_days: int = 3
    idle_alert_cash_pct: float = 60.0
    # SIZING WAŻONY PRZEKONANIEM — ADAPTACJA DO ŚWIEŻEJ PRZEWAGI (rekomendacja #4,
    # 2026-09-02). Conviction-sizing wzmacnia pozycje; gdy PRZEWAGA (payoff = śr.
    # wygrana / śr. strata z ostatnich zamknięć) SŁABNIE, wzmacnianie amplifikuje
    # też słabe wybory. Gdy włączone, efektywny mnożnik conviction jest skalowany
    # LINIOWO przewagą: przy payoff <= conviction_edge_min_payoff mnożnik ściągany
    # do 1,0 (brak wzmacniania), przy payoff >= conviction_edge_full_payoff pełny
    # (do conviction_size_max_mult). Działa TYLKO w dół (nigdy nie dodaje agresji)
    # — to bezpiecznik: słaby edge => grasz ostrożniej. OFF => stały mnożnik.
    conviction_edge_adaptive_enabled: bool = True
    conviction_edge_min_payoff: float = 2.0
    conviction_edge_full_payoff: float = 4.0
    # Ile ostatnich ZAMKNIĘĆ (od epoki statystyk) liczy „świeżą" przewagę do #4.
    conviction_edge_lookback_trades: int = 20

    # PEŁNE ZAINWESTOWANIE + ROTACJA (2026-09-15, na wyraźną prośbę właściciela).
    # Mechaniczna warstwa po wyjściach mechanicznych i po decyzjach Claude'a:
    # (1) DEPLOY — dopóki jest wolna gotówka i wolne sloty, kupuje najlepsze
    #     confluentne setupy (ranking = entry_confluence.score + momentum), żeby
    #     gotówka nie leżała; (2) ROTACJA — przy pełnym portfelu, gdy nowy kandydat
    #     jest WYRAŹNIE lepszy od najsłabszej trzymanej pozycji, sprzedaje najsłabszą
    #     i wchodzi w nową. Wszystko przez ten SAM tor gate'ów/sizingu/egzekucji co
    #     Claude, więc halty/limity/cooldown/earnings/blacklist obowiązują.
    # Claude jako WETO: nie kupuje nazwy, którą Claude w tym cyklu oznaczył SELL.
    # OSTRZEŻENIE: to maksymalizuje obrót — przy ujemnym edge zwielokrotnia koszty
    # i straty. Kill-switch = auto_deploy_enabled=false. OFF => zachowanie jak dotąd.
    auto_deploy_enabled: bool = False
    # ROTACJA (profil „umiarkowany"): nowy setup musi mieć score o tyle wyższy niż
    # najsłabsza trzymana, a najsłabsza musi być ~zero/na minusie (pnl <= max_pnl),
    # żeby nie wyrzucać wygranych i nie handlować w kółko (anty-ping-pong).
    auto_deploy_rotation_margin: int = 1
    auto_deploy_rotation_max_pnl_pct: float = 1.0
    # Bezpiecznik anty-churn: maks. wymian na cykl.
    auto_deploy_max_rotations_per_cycle: int = 2
    # Nie zawracaj sobie głowy resztką gotówki poniżej tego progu (USD/EUR).
    # 2026-11-24 (go-live €120): 25->10. Na €120 próg €25 zostawiał €24 „resztki",
    # która SPOKOJNIE funduje kolejną wykonalną pozycję (min. zlecenia Krakena €3-8).
    # €10 = deployuj póki mieści się realne zlecenie, niżej zostaw jako prawdziwy pył.
    auto_deploy_min_cash_usd: float = 10.0
    # ANTY-KONCENTRACJA: pojedyncze auto-wejście celuje w ten % KONTA (a nie w
    # cały wolny cash), więc gotówka rozkłada się na kilka najlepszych nazw
    # (~100/ten% pozycji), zamiast wpakować ~max_position_pct w jedną. Risk-cap i
    # tak przycina; twardym sufitem pojedynczej pozycji zostaje max_position_pct.
    # Gdy kwalifikujących się setupów jest mniej, część gotówki może zostać —
    # świadomie NIE dopychamy kapitału w słabe nazwy. 100 => brak rozkładu.
    auto_deploy_max_position_pct: float = 25.0

    database_url: str = "sqlite:///./data/trading.db"

    # --- Powiadomienia PUSH (telefon / Apple Watch przez PWA) ----------------
    # Web Push wymaga pary kluczy VAPID (wygeneruj raz: docker compose exec -T
    # app python scripts/gen_vapid.py, wklej do .env). Puste = push wyłączony (apka działa
    # normalnie, tylko bez powiadomień). vapid_subject to kontakt "mailto:" lub
    # URL wymagany przez spec Web Push. Powiadomienie leci przy KAŻDEJ realnej
    # transakcji (kupno/sprzedaż): co, ile, po ile, stan konta.
    vapid_public_key: str = ""
    vapid_private_key: str = ""
    vapid_subject: str = "mailto:darius.gruszczynski@gmail.com"
    push_enabled: bool = True

    # Format: "user1:pass1,user2:pass2". PUSTE = FAIL-CLOSED: panel zwraca 503 na
    # /api (poza linkiem RO), zamiast wpuszczać każdego -- na żywej kasie otwarte
    # sterowanie jest niedopuszczalne. Ustaw login:hasło, żeby odblokować panel.
    dashboard_users: str = ""

    # --- Alarm bezpieczeństwa: nieautoryzowany dostęp -----------------------
    # Gdy z jednego IP posypie się seria błędnych logowań (>= progu w 15 min),
    # leci JEDEN alarm push (z cooldownem), żeby właściciel wiedział, że ktoś
    # próbuje wejść do sterowania botem. Ślad każdej próby ląduje w audit_log.
    security_alert_enabled: bool = True
    security_alert_failed_logins: int = 5

    # --- Alerty wynikowe na telefon ----------------------------------------
    # Alert push, gdy DZIENNY wynik konta przekroczy próg (w obie strony): +X%
    # (mocny dzień) albo -X% (duży zjazd), żeby wiedzieć bez zaglądania do apki.
    # Leci RAZ na dzień na kierunek (dedup w SystemState). Podsumowanie tygodnia
    # to osobny, zwięzły push raz w tygodniu (dzień/godzina niżej).
    day_pnl_alert_enabled: bool = True
    day_pnl_alert_pct: float = 5.0
    weekly_report_enabled: bool = True
    weekly_report_weekday: int = 6   # 0=pon ... 6=niedz (APScheduler day_of_week)
    weekly_report_hour: int = 18
    # --- Alert słabnącej przewagi (rekomendacja #6) -------------------------
    # Tygodniowy push-raport pokazuje teraz linię PRZEWAGI (payoff = śr. wygrana /
    # śr. strata). Gdy payoff spadnie poniżej edge_alert_payoff_floor, raport
    # dokleja ostrzeżenie „przewaga słabnie" -- żeby zobaczyć degradację strategii
    # zanim zje wynik (audyt złapał spadek 4.89x -> 3.31x w tydzień). 0 = bez alertu.
    edge_alert_payoff_floor: float = 2.5

    # --- Automatyczna kopia bazy -------------------------------------------
    # Raz dziennie robimy migawkę bazy SQLite (transakcje, decyzje, staty) do
    # data/backups/ przez natywne SQLite backup API (bezpieczne na żywej bazie),
    # trzymając ostatnie db_backup_keep kopii. Awaria dysku/pliku nie kasuje
    # wtedy całej historii bota. Działa tylko dla bazy SQLite (domyślna).
    db_backup_enabled: bool = True
    db_backup_keep: int = 14
    db_backup_hour: int = 3

    # Read-only share link: gdy ustawisz sekret, każdy z linkiem
    # https://.../?share=<SEKRET> zobaczy dashboard TYLKO DO ODCZYTU (bez
    # logowania, bez żadnych przycisków/handlu -- serwer przepuszcza tylko GET
    # na dane, blokuje wszystkie akcje). Puste = udostępnianie wyłączone.
    # Wygeneruj długi losowy: python -c "import secrets; print(secrets.token_urlsafe(24))"
    share_token: str = ""

    @property
    def whitelist_symbols(self) -> list[str]:
        return [s.strip().upper() for s in self.trading_whitelist.split(",") if s.strip()]

    @property
    def crypto_symbols(self) -> list[str]:
        """Pary krypto do handlu na venue 'crypto', np. ['BTC/USD', 'ETH/USD'].
        Zachowuje separator '/' (format par Alpaca), normalizuje wielkość liter."""
        return [s.strip().upper() for s in self.crypto_universe.split(",") if s.strip()]

    @property
    def symbol_blacklist_set(self) -> set[str]:
        return {s.strip().upper() for s in self.symbol_blacklist.split(",") if s.strip()}

    @property
    def extended_whitelist_symbols(self) -> list[str]:
        return [s.strip().upper() for s in self.extended_whitelist.split(",") if s.strip()]

    @property
    def extended_candidate_pool_symbols(self) -> list[str]:
        return [s.strip().upper() for s in self.extended_candidate_pool.split(",") if s.strip()]

    @property
    def high_spread_symbol_list(self) -> list[str]:
        return [s.strip().upper() for s in self.high_spread_symbols.split(",") if s.strip()]

    @property
    def defensive_symbol_list(self) -> list[str]:
        """Names allowed to be BOUGHT even in a risk-off regime -- gold, bonds
        and inverse ETFs that tend to hold up (or profit) when the broad market
        falls. Everything else is HOLD-only while risk-off."""
        return [s.strip().upper() for s in self.defensive_symbols.split(",") if s.strip()]

    @property
    def extended_defensive_symbol_list(self) -> list[str]:
        """Names the extended-hours leg may still BUY in a risk-off regime.
        Empty by default -- risk-off forces HOLD (cash)."""
        return [s.strip().upper() for s in self.extended_defensive_symbols.split(",") if s.strip()]

    @property
    def dashboard_credentials(self) -> dict[str, str]:
        creds: dict[str, str] = {}
        for pair in self.dashboard_users.split(","):
            if ":" not in pair:
                continue
            user, pw = pair.split(":", 1)
            user = user.strip()
            if user:
                creds[user] = pw.strip()
        return creds


@lru_cache
def get_settings() -> Settings:
    return Settings()
