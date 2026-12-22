#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# GielDarek -- deploy "wielkiej przebudowy" (PM-mode, dynamiczne uniwersum,
# newsy Alpaca/AlphaVantage/NewsAPI/SerpAPI, blackout newsów, zdjęty kaganiec,
# popupy). Idempotentny: można puszczać wielokrotnie.
#
# Co robi:
#   1. Przełącza repo na gałąź deployową i zaciąga najnowszy kod.
#   2. Wymusza w .env (i .env.staging) wszystkie NIE-sekretne knoby tej zmiany
#      -- bo .env nadpisuje kod, więc bez tego część zmian by nie weszła.
#   3. Przebudowuje i restartuje kontenery (prod app + staging) z tego kodu.
#   4. Sprawdza health.
#
# NIE dotyka sekretów: kluczy Alpaca ani kluczy newsów. Klucze newsów muszą już
# być w .env (skrypt tylko ostrzega, jeśli ich nie ma). Klucze Alpaca zostają
# nietknięte (prod = żywe, staging = paper -- świadomie różne).
#
# Użycie (na serwerze, w katalogu repo):  ./deploy/deploy.sh
# ---------------------------------------------------------------------------
set -euo pipefail

BRANCH="claude/automated-stock-trading-app-ulacio"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
echo "==> Repo: $ROOT"

# --- 1) Kod ----------------------------------------------------------------
echo "==> Pobieram gałąź $BRANCH"
git fetch origin "$BRANCH"
git checkout "$BRANCH"
git reset --hard "origin/$BRANCH"   # .env jest w .gitignore, więc go NIE rusza
echo "==> Kod na: $(git rev-parse --short HEAD) $(git log -1 --format=%s)"

# WAŻNE (fix jednokomitowego opóźnienia knobów): ten skrypt WŁAŚNIE sam siebie
# nadpisał przez git reset, ale bash wykonuje dalej STARĄ wersję z pamięci -- więc
# apply_knobs poniżej brałby wartości z POPRZEDNIEGO commita. Re-exec świeżej
# wersji RAZ, żeby knoby i build biegły z AKTUALNEGO kodu.
if [ -z "${GIELD_DEPLOY_REEXEC:-}" ]; then
  export GIELD_DEPLOY_REEXEC=1
  exec bash "$ROOT/deploy/deploy.sh" "$@"
fi

# --- 1b) Asystent OKI (osobna apka) -------------------------------------------
# Jednorazowo zakłada na serwerze timer synchronizacji Asystenta OKI (prywatne repo
# OKI-). Używa wyłącznie własnych nazw (oki-asystent-sync), przy kolizji nic nie
# robi i ZAWSZE kończy się sukcesem -- nie może zatrzymać ani zepsuć tego deployu.
timeout 120 bash "$ROOT/deploy/oki-bootstrap.sh" || echo "   (oki-bootstrap pominięty)"

# --- 2) .env: wymuś nie-sekretne knoby (idempotentnie) ---------------------
setenv() { # setenv KEY VALUE FILE
  local k="$1" v="$2" f="$3"
  touch "$f"
  sed -i "/^${k}=/d" "$f"
  printf '%s=%s\n' "$k" "$v" >> "$f"
}

apply_knobs() { # apply_knobs FILE
  local f="$1"
  [ -f "$f" ] || { echo "   (pomijam $f -- brak pliku)"; return 0; }
  echo "==> Ustawiam knoby w $f"
  # --- STRATEGIA POZYCYJNA (dzienna) -- 2026-07-28 ---
  setenv SIGNAL_TIMEFRAME 1d "$f"                 # świece dzienne (jak backtest)
  setenv POLL_INTERVAL_MINUTES 30 "$f"           # co 30 min: mechaniczne wyjścia
  setenv EXTENDED_POLL_INTERVAL_MINUTES 30 "$f"
  setenv FULL_ANALYSIS_EVERY_MINUTES 60 "$f"     # AGRESYWNIE (2026-09-14): PROAKTYWNY skan co 60 min — bot sam szuka wejść, nie czeka biernie na ruch >=2%. To był GŁÓWNY powód bezczynności (0 = tylko reakcja na skok/news).
  # PROFIL JAKOŚCI (2026-09-15, rekomendacja po symulacji Monte Carlo): agresja
  # (auto-deploy, luźne progi) na UJEMNYM edge pogłębiała stratę — cofnięta. Teraz
  # MNIEJ, MOCNIEJSZYCH wejść i mniejsze ryzyko, póki trafność nie przebije progu
  # opłacalności 31,2%. Cała gra toczy się o JAKOŚĆ wejść, nie o obrót.
  setenv PRICE_MOVE_TRIGGER_PCT 3.0 "$f"         # mniej reaktywnego churnu/whipsawu (było 2.0)
  setenv EXTENDED_PRICE_MOVE_TRIGGER_PCT 3.0 "$f"
  setenv EXTENDED_FULL_ANALYSIS_EVERY_MINUTES 0 "$f"
  setenv CLAUDE_MIN_REANALYSIS_MINUTES 20 "$f"   # rekom. #3: nie pytaj Claude częściej niż co 20 min (oscylacje +/-3%)
  # JEDEN SILNIK: noga POZA SESJĄ (extended/after-hours) WYŁĄCZONA -- cały handel
  # prowadzi jeden zdyscyplinowany silnik pozycyjny (sesja regularna).
  setenv EXTENDED_ENABLED false "$f"
  # Trzymanie pozycyjne, ale BEZ trzymania zysków za długo (2026-08-05)
  setenv MIN_HOLD_MINUTES 1440 "$f"             # min. 1 dzień (swing dzienny) — mniej whipsawu; stop i furtka zysku i tak działają
  setenv MIN_HOLD_PROFIT_BYPASS_PCT 3.0 "$f"    # realny zysk (>=3%) bierzemy OD RAZU (było 4% — audyt: zyski wisiały ~2 dni)
  setenv HARD_TAKE_PROFIT_PCT 6.0 "$f"           # mocny ruch (+6%) kasujemy, nie oddajemy (było 8% — bierzemy zysk szybciej)
  setenv STOP_LOSS_MIN_PCT 3.0 "$f"
  setenv TRAILING_STOP_FRAC 0.6 "$f"
  # Progresywne wejścia: więcej pozycji, ale każda kolejna wymaga mocniejszego sygnału
  setenv MIN_BUY_CONFIDENCE 0.60 "$f"           # JAKOŚĆ: wyższy próg (0.52 -> 0.60) — tylko mocniejsze przekonanie
  setenv PROGRESSIVE_CONFIDENCE_STEP 0.03 "$f"  # kolejne wejścia wymagają coraz mocniejszego sygnału
  setenv PROGRESSIVE_CONFIDENCE_CAP 0.9 "$f"
  # JAKOŚĆ: mechaniczny próg konfluencji podniesiony 1 -> 2 (min. 2 z 3: trend +
  # MACD + RSI). To GŁÓWNA dźwignia trafności — mniej, ale mocniejszych setupów.
  setenv ENTRY_MIN_SCORE 2 "$f"
  setenv RISK_PER_TRADE_PCT 2.0 "$f"             # mniejsze ryzyko/trade (3 -> 2), póki edge nieudowodniony (mniejsze obsunięcia)
  # Scenariusz A (2026-08-18, na odpowiedzialność właściciela): sizing ważony
  # przekonaniem — mocny sygnał do WIĘKSZEJ pozycji, TWARDY sufit 6% ryzyka/trade.
  # Audyt 2026-09-02 (12 transakcji od wdrożenia 2×): payoff 4.89×→3.1×,
  # edge/trade $0.46→$0.17, śr. STRATA pogłębiona −0.61→−0.96 przy PŁASKIEJ
  # śr. wygranej (2× powiększało przegrane, nie wygrane). Zgodnie z planem
  # z docs/zalozenia-analiza.md (2.1/4.2) cofnięto mnożnik 2.0 → 1.5 —
  # miękkie przycięcie amplifikacji strat, teza sizingu częściowo utrzymana.
  setenv CONVICTION_SIZING_ENABLED true "$f"
  setenv CONVICTION_SIZE_MAX_MULT 1.5 "$f"
  setenv CONVICTION_MAX_RISK_PER_TRADE_PCT 6.0 "$f"
  # Rekom. #4: gdy PRZEWAGA (payoff) słabnie, ściągnij mnożnik conviction do 1,0
  # (tylko w dół -- słaby edge => ostrożniej). Payoff 2.0..4.0 -> mnożnik 1x..pełny.
  setenv CONVICTION_EDGE_ADAPTIVE_ENABLED true "$f"
  setenv CONVICTION_EDGE_MIN_PAYOFF 2.0 "$f"
  setenv CONVICTION_EDGE_FULL_PAYOFF 4.0 "$f"
  setenv MAX_CONCURRENT_POSITIONS 10 "$f"        # JAKOŚĆ: mniej równoczesnych, bardziej wybiórczo (było 16)
  setenv MAX_NEW_POSITIONS_PER_DAY 0 "$f"        # 0 = BEZ dziennego limitu wejść (decyzja właściciela 2026-09-21: jest sygnał -> wchodzimy; hamują tylko gotówka, ryzyko/transakcję, sufit równoczesnych i próg pewności)
  setenv MAX_POSITION_PCT 90 "$f"
  setenv ENTRY_FILTER_ENABLED true "$f"
  setenv AUTO_DEMOTE_ENABLED true "$f"           # JAKOŚĆ: kwarantanna nazw z chronicznie ujemną historią (>=5 zamknięć, <40% traf.)
  # Reżim: twarda gotówka w risk-off (adaptive off -> gate on)
  setenv ADAPTIVE_RISK_ENABLED false "$f"
  setenv REGIME_GATE_ENABLED true "$f"
  # OPUS KONTROLER — WSTRZYMANY (2026-09-11, decyzja właściciela: na kilka tygodni
  # Opus NIE steruje knobami; jest dostępny wyłącznie do pytań/eskalacji). Seed jest
  # SYMETRYCZNY: false → pauza + wyczyszczenie starych nadpisań przy starcie, żeby
  # rządziła baza z env powyżej. Wznowienie = flip na true + redeploy.
  setenv OPUS_CONTROLLER_ENABLED false "$f"
  # P4 (2026-09-11): wejścia napędza mechanika (konfluencja), Claude = weto.
  # Odblokowuje leżącą gotówkę na potwierdzonych technicznie setupach.
  setenv MECHANICAL_ENTRIES_ENABLED true "$f"
  # PEŁNE ZAINWESTOWANIE + ROTACJA — WYŁĄCZONE (2026-09-15, po symulacji Monte Carlo):
  # na ujemnym edge koncentracja/obrót pogłębiały stratę (mediana −27%/rok vs −7%).
  # Kod zostaje (kill-switch), włączenie = flip na true. Wracamy do niego dopiero,
  # gdy trafność przebije próg opłacalności (~31%).
  setenv AUTO_DEPLOY_ENABLED false "$f"
  setenv AUTO_DEPLOY_ROTATION_MARGIN 1 "$f"
  setenv AUTO_DEPLOY_ROTATION_MAX_PNL_PCT 1.0 "$f"
  setenv AUTO_DEPLOY_MAX_ROTATIONS_PER_CYCLE 2 "$f"
  # Anty-koncentracja: jedno auto-wejście celuje w ~25% konta, więc gotówka
  # rozkłada się na ~4 najlepsze nazwy zamiast wpaść w jedną (sufit = max_position_pct).
  setenv AUTO_DEPLOY_MAX_POSITION_PCT 25.0 "$f"
  setenv DEFENSIVE_SYMBOLS GLD,TLT "$f"
  # Rekom. #1: ciasne, GŁĘBOKO PŁYNNE uniwersum STATYCZNE (dynamic OFF). Śmieciowe
  # pojedyncze nazwy z dynamicznego skanu (JAZZ/NDSN/ROST -- przecieki audytu) na
  # czarnej liście. Pozycje spoza whitelisty zostaną domknięte przy najbliższym cyklu.
  setenv TRADING_WHITELIST SPY,QQQ,AAPL,MSFT,NVDA,AMZN,GOOGL,META,AVGO,NFLX,COST,JPM,V,LLY,SMH,GLD,TLT "$f"
  setenv SYMBOL_BLACKLIST TQQQ,SQQQ,SOXL,SOXS,TNA,TZA,SPXL,SPXS,UPRO,SPXU,UDOW,SDOW,TMF,TMV,LABU,LABD,YINN,YANG,NUGT,DUST,JNUG,JDST,BOIL,KOLD,UVXY,SVXY,VIXY,UVIX,SVIX,SH,XLE,XLU,XLF,XLP,XLI,SLV,JAZZ,NDSN,ROST "$f"
  setenv DYNAMIC_UNIVERSE_ENABLED false "$f"
  setenv UNIVERSE_MAX_SYMBOLS 24 "$f"
  # Tokeny: NIE haltujemy na brak (właściciel auto-doładowuje). Budżet to tylko
  # kotwica licznika "zostało $" na UI (pauza i tak wyłączona). Prod .env miał
  # zostawiony testowy CLAUDE_MONTHLY_BUDGET_USD=1, przez co licznik pokazywał
  # "wyczerpany" -- ustawiamy sensowną wartość wyświetlania (zmień, gdy chcesz).
  setenv CLAUDE_PAUSE_TRADING_AT_BUDGET false "$f"
  setenv CLAUDE_ESCALATION_ENABLED false "$f"
  setenv CLAUDE_MONTHLY_BUDGET_USD 150 "$f"
  # Bezpieczeństwo danych: brak newsów = stop nowych wejść + alarm.
  setenv NEWS_BLACKOUT_HALT_ENABLED true "$f"
  setenv NEWS_MIN_HEADLINES 3 "$f"
  # --- Bezpieczeństwo (paczka, 2026-08-21) ---
  # Alarm push przy serii nieudanych logowań (nieautoryzowany dostęp).
  setenv SECURITY_ALERT_ENABLED true "$f"
  setenv SECURITY_ALERT_FAILED_LOGINS 5 "$f"
  # Alerty wynikowe: próg dnia (+/-5%) + tygodniowe podsumowanie (niedz 18:00).
  setenv DAY_PNL_ALERT_ENABLED true "$f"
  setenv DAY_PNL_ALERT_PCT 5.0 "$f"
  setenv WEEKLY_REPORT_ENABLED true "$f"
  setenv EDGE_ALERT_PAYOFF_FLOOR 2.5 "$f"       # rekom. #6: ostrzeż w raporcie gdy payoff < 2.5x
  # Rekom. B: kupno nazw o szerokim spreadzie jako marketable-LIMIT (mniej poślizgu).
  setenv REGULAR_MARKETABLE_LIMIT_ENABLED true "$f"
  setenv REGULAR_LIMIT_BUFFER_PCT 0.3 "$f"
  # Codzienna kopia zapasowa bazy SQLite (data/backups/, ostatnie 14 kopii).
  setenv DB_BACKUP_ENABLED true "$f"
  setenv DB_BACKUP_KEEP 14 "$f"
  setenv DB_BACKUP_HOUR 3 "$f"
  # Read-only token dla WIDGETU iPhone (Scriptable) i linku podglądu: pozwala
  # TYLKO na GET dashboardu (status/portfel/widget/historia/audyt) — ŻADNEGO
  # handlu ani sterowania. Bez niego /api/widget?share=... zwraca 401. Chcesz
  # odciąć/zmienić? Podmień token tutaj albo ustaw pusty i redeploy.
  setenv SHARE_TOKEN gd-ro-8f3ktq29xr7v "$f"
}

apply_knobs .env
apply_knobs .env.staging

# Ostrzeżenie, jeśli brakuje kluczy newsów (skrypt ich NIE wpisuje -- to sekrety)
for K in ALPHA_VANTAGE_API_KEY NEWSAPI_API_KEY SERPAPI_API_KEY; do
  if ! grep -qE "^${K}=.+" .env 2>/dev/null; then
    echo "   UWAGA: brak $K w .env -- to źródło newsów będzie pominięte (Alpaca News i tak działa)."
  fi
done

# FAIL-CLOSED: bez DASHBOARD_USERS panel jest teraz ZABLOKOWANY (503 na /api),
# a nie otwarty dla każdego. To sekret (login:hasło), więc skrypt go NIE wpisuje
# -- tylko krzyczy, gdyby go brakowało, żeby prod nie został bez sterowania.
if ! grep -qE "^DASHBOARD_USERS=.+" .env 2>/dev/null; then
  echo "   !! UWAGA: brak DASHBOARD_USERS w .env -- panel będzie ZABLOKOWANY (fail-closed)."
  echo "      Ustaw:  echo 'DASHBOARD_USERS=login:HASLO' >> .env   i zrestartuj (docker compose up -d)."
fi

# --- 3) Build + restart ----------------------------------------------------
# Stempel wersji do obrazu: apka pokaże ten sam SHA co niżej, więc jednym
# spojrzeniem widać, czy na serwerze działa najnowszy kod.
export GIT_SHA="$(git rev-parse --short HEAD)"
export BUILD_TIME="$(date -u +%Y-%m-%dT%H:%MZ)"
# KLUCZOWE: HTTPS obsługuje kontener Caddy z docker-compose.caddy.yml. Jeśli
# deploy uruchamia compose BEZ tego pliku, Caddy staje się "sierotą": każdy
# `up -d --build` przerabia sieć proda i ROZŁĄCZA Caddy od apki -> publiczny
# adres pada mimo działającego backendu (białe/czarne ekrany, "nie można
# połączyć"). Dlatego KAŻDA komenda compose obejmuje oba pliki, gdy Caddy jest
# obecny -- app i Caddy są zarządzane jako jeden projekt i nigdy się nie rozjadą.
COMPOSE="docker compose -f docker-compose.yml"
[ -f "$ROOT/deploy/docker-compose.caddy.yml" ] && COMPOSE="$COMPOSE -f $ROOT/deploy/docker-compose.caddy.yml"
# UWAGA: śpiewnik jest teraz CAŁKOWICIE osobnym stackiem (projekt compose
# "spiewnik", własna sieć/port) i NIE jest częścią tego deployu — patrz
# songbook/deploy/spiewnik.sh. Ten skrypt dotyczy wyłącznie GielDarka.
echo "==> Przebudowuję i restartuję kontenery (prod + staging) -- wersja $GIT_SHA"
# Buildkit potrafi rzucić przejściowym "rpc error: EOF" (dwa obrazy naraz na
# ciaśniejszej maszynie). Najpierw pewny PROD (app), potem staging; każdy z
# retry, żeby jedna czkawka nie wywalała deployu i nie zostawiała starej wersji.
build_with_retry() { # build_with_retry SERVICE
  local svc="$1" ok=0 i
  for i in 1 2 3; do
    if $COMPOSE up -d --build "$svc"; then ok=1; break; fi
    echo "   build '$svc' próba $i nieudana (buildkit?) -- ponawiam za 6s..."; sleep 6
  done
  [ "$ok" = 1 ]
}
# Podpięcie Caddy (HTTPS) do sieci proda MUSI biec ZAWSZE -- także gdy build apki
# padnie. Inaczej przy nieudanym buildzie skrypt kończył PRZED tym krokiem i
# zostawiał Caddy osieroconego (publiczny adres = BIAŁY EKRAN), mimo że stara,
# działająca wersja apki dalej chodziła. Dlatego reconnect jest w trap EXIT.
reconnect_caddy() {
  $COMPOSE up -d caddy 2>/dev/null && echo "   Caddy podpięty do sieci proda (HTTPS OK)" \
    || echo "   (Caddy pominięty -- brak pliku caddy albo portów 80/443)"
}
# WYŁĄCZNIK: plik deploy/WYLACZONY = GielDarek wyłączony przez właściciela (nie używa go).
# Usuwamy wtedy kontenery app i app-staging (wolumeny z danymi ZOSTAJĄ), a Caddy
# podnosimy z --no-deps (bez tego depends_on: app znów uruchomiłby bota). HTTPS dla
# pozostałych stron (OKI, śpiewnik, zdrowie, IT) działa dalej. Włączenie z powrotem:
# usuń plik deploy/WYLACZONY i zrób commit.
if [ -f "$ROOT/deploy/WYLACZONY" ]; then
  echo "==> GielDarek WYŁĄCZONY (deploy/WYLACZONY): usuwam kontenery app i app-staging, Caddy zostaje"
  $COMPOSE rm -s -f app app-staging || echo "   (usuwanie kontenerów: błąd -- sprawdź docker compose ps)"
  $COMPOSE up -d --no-deps caddy && echo "   Caddy działa (HTTPS dla pozostałych stron OK)" \
    || echo "   (Caddy pominięty -- brak pliku caddy albo portów 80/443)"
else
  trap reconnect_caddy EXIT
  build_with_retry app || { echo "!! PROD build nieudany po 3 próbach -- zostaje poprzednia wersja (Caddy i tak podpięty)"; exit 1; }
  build_with_retry app-staging || echo "   UWAGA: staging build nieudany -- prod działa, staging pominięty."
  # Upewnij się, że Caddy (HTTPS) stoi i jest na aktualnej sieci proda.
  reconnect_caddy
  trap - EXIT
fi

# --- 3b) Caddy: nowy Caddyfile -> walidacja, potem odtworzenie kontenera -----
# Caddyfile jest podpięty jako POJEDYNCZY plik (bind mount). Po `git reset` to nowy
# plik (nowy inode), a kontener dalej widzi STARY -- więc zmiana Caddyfile nie
# wchodziła bez ręcznego restartu. Tu: gdy treść się zmieniła, najpierw
# `caddy validate` w jednorazowym kontenerze (bez sieci); tylko poprawny plik
# odtwarza kontener Caddy (certy zostają w wolumenie caddy_data). Niepoprawny =
# zostaje stary, działający Caddy.
odswiez_caddy() {
  local f="$ROOT/deploy/Caddyfile.docker" znak="$ROOT/.last_caddyfile_sha" nowy
  [ -f "$f" ] && [ -f "$ROOT/deploy/docker-compose.caddy.yml" ] || return 0
  nowy="$(sha256sum "$f" | cut -c1-16)"
  [ "$nowy" = "$(cat "$znak" 2>/dev/null)" ] && return 0
  if docker run --rm --network none -v "$f:/etc/caddy/Caddyfile:ro" caddy:2 \
       caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/tmp/caddy-validate.log 2>&1; then
    if $COMPOSE up -d --no-deps --force-recreate caddy; then
      echo "$nowy" > "$znak"
      echo "   Caddy odtworzony z nowym Caddyfile"
    fi
  else
    echo "   !! Caddyfile NIEPOPRAWNY -- zostaje poprzedni Caddy:"; tail -5 /tmp/caddy-validate.log | sed 's/^/      /'
  fi
}
odswiez_caddy || echo "   (odświeżenie Caddy pominięte)"
# Raport Asystenta OKI (prywatny kanał diagnostyczny; skrypt z prywatnego repo, tylko odczyt).
if [ -x /opt/oki-asystent/diag.sh ]; then
  sleep 30   # czas na wystawienie certyfikatu dla nowej nazwy
  timeout 90 /opt/oki-asystent/diag.sh "po deployu Gie-d" >/dev/null 2>&1 || true
fi

# --- 4) Health -------------------------------------------------------------
echo "==> Status kontenerów"
$COMPOSE ps
echo "==> Czekam na start i sprawdzam health (prod :8000)"
# "Zdrowy" = serwer ZWRACA jakikolwiek kod HTTP (200 = OK, 401 = działa, tylko za
# loginem -- bo /api/status jest chronione, a curl z serwera nie ma sesji). Tylko
# BRAK odpowiedzi (000 = nie słucha / timeout) to realny problem. Wcześniej
# curl -f traktował 401 jako błąd i fałszywie krzyczał "nie odpowiada".
health_code=000
for i in 1 2 3 4 5 6; do
  sleep 4
  health_code="$(curl -s -m 5 -o /dev/null -w "%{http_code}" localhost:8000/api/status 2>/dev/null || echo 000)"
  [ "$health_code" != "000" ] && break
done
[ "$health_code" != "000" ] && echo "   OK: serwer odpowiada (HTTP $health_code)" || echo "   UWAGA: brak odpowiedzi po ~24s -- sprawdź: docker compose logs -f app"
# Zapisz OSTATNIO UDANY commit (po udanym buildzie proda). autopull porównuje
# do tego pliku, nie do HEAD -- więc nieudany build (który i tak przesunął HEAD)
# zostanie PONOWIONY przy następnym cyklu zamiast być uznany za wdrożony.
git rev-parse HEAD > "$ROOT/.last_deployed_sha"
echo "==> Gotowe (wdrożono $(git rev-parse --short HEAD)). Dashboard: :8000 (prod), :8092 (staging)"
