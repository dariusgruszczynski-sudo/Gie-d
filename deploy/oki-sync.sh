#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Asystent OKI – synchronizacja z prywatnego repo (PULL, bez SSH z zewnątrz).
# Uruchamiany na serwerze przez oki-asystent-sync.timer co 5 minut (root).
#
#  1. Pobiera gałąź main repo OKI- kluczem tylko-do-odczytu (deploy key).
#     Dopóki klucz nie jest dodany w GitHubie, wysyła go przez ntfy na temat
#     instalacyjny (najwyżej raz na 6 h) i kończy.
#  2. Gdy pojawi się nowy commit – uruchamia deploy/instaluj.sh (który przerywa
#     przy każdej kolizji z istniejącymi rzeczami na serwerze).
#  3. Zmiana pliku deploy/wymus-plan.txt = wyślij plan zakupów teraz.
#  4. Aktualizuje sam siebie z deploy/sync.sh w repo.
#
# Wszystko w /opt/oki-asystent-sync. Nie dotyka żadnych innych aplikacji.
# ---------------------------------------------------------------------------
set -u

DIR="${OKI_SYNC_DIR:-/opt/oki-asystent-sync}"
URL="${OKI_SYNC_URL:-git@github.com:dariusgruszczynski-sudo/OKI-.git}"
BRANCH=main
SETUP_TOPIC="oki-setup-55ee0f277b5f"
NTFY="${NTFY_SERVER:-https://ntfy.sh}"
REPO="$DIR/repo"

LOG() { echo "[oki-sync] $*"; }

ntfy() { # ntfy TEMAT TYTUL TRESC
  command -v python3 >/dev/null || return 0
  python3 -c 'import json,sys; print(json.dumps({"topic":sys.argv[1],"title":sys.argv[2],"message":sys.argv[3]}))' "$1" "$2" "$3" \
    | curl -fsS -m 15 -H 'Content-Type: application/json' --data-binary @- "$NTFY" >/dev/null 2>&1 || true
}

# Klucz hosta github.com (ed25519, odcisk SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU)
echo "github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl" > "$DIR/known_hosts"
export GIT_SSH_COMMAND="ssh -i $DIR/deploy_key -o IdentitiesOnly=yes -o BatchMode=yes -o UserKnownHostsFile=$DIR/known_hosts -o StrictHostKeyChecking=yes -o HostKeyAlgorithms=ssh-ed25519 -o ConnectTimeout=20"

# --- 1) Pierwsze pobranie repo -------------------------------------------------
if [ ! -d "$REPO/.git" ]; then
  rm -rf "$REPO.tmp"
  if ! git clone -q --depth 1 --branch "$BRANCH" "$URL" "$REPO.tmp" 2>"$DIR/ostatni-blad.log"; then
    rm -rf "$REPO.tmp"
    LOG "brak dostępu do repo: $(tail -1 "$DIR/ostatni-blad.log")"
    teraz=$(date +%s); ostatnio=$(cat "$DIR/.klucz-wyslany" 2>/dev/null || echo 0)
    if [ $((teraz - ostatnio)) -ge 21600 ]; then
      tresc="Dodaj ten klucz w GitHubie (bez terminala):
repo OKI- → Settings → Deploy keys → Add deploy key
Title: serwer OKI
Key (skopiuj całą linię):

$(cat "$DIR/deploy_key.pub")

NIE zaznaczaj 'Allow write access'. Serwer sam spróbuje ponownie w ciągu 5 minut."
      ntfy "$SETUP_TOPIC" "OKI: dodaj klucz serwera do GitHuba" "$tresc"
      echo "$teraz" > "$DIR/.klucz-wyslany"
    fi
    exit 0
  fi
  mv "$REPO.tmp" "$REPO"
  LOG "repo pobrane"
fi

# --- 2) Nowy commit? -----------------------------------------------------------
git -C "$REPO" fetch -q --depth 1 origin "$BRANCH" 2>"$DIR/ostatni-blad.log" || { LOG "fetch nieudany: $(tail -1 "$DIR/ostatni-blad.log")"; exit 0; }
NOWY=$(git -C "$REPO" rev-parse FETCH_HEAD)
STARY=$(cat "$DIR/.wdrozony" 2>/dev/null || echo none)
NIEUDANY=$(cat "$DIR/.nieudany" 2>/dev/null || echo none)
if [ "$NOWY" = "$STARY" ] || [ "$NOWY" = "$NIEUDANY" ]; then
  exit 0
fi
git -C "$REPO" reset -q --hard FETCH_HEAD
LOG "nowa wersja ${STARY:0:7} -> ${NOWY:0:7}"

# samoaktualizacja (zadziała od następnego uruchomienia)
if [ -f "$REPO/deploy/sync.sh" ] && ! cmp -s "$REPO/deploy/sync.sh" "$DIR/sync.sh"; then
  install -m 700 "$REPO/deploy/sync.sh" "$DIR/sync.sh"
  LOG "zaktualizowano sync.sh"
fi

ENVF="$REPO/deploy/serwer.env"
[ -f "$ENVF" ] || ENVF=/dev/null
TOPIC=$(grep -E '^NTFY_TOPIC=' "$ENVF" 2>/dev/null | head -1 | cut -d= -f2-)
TOPIC="${TOPIC:-$SETUP_TOPIC}"

PIERWSZY=0; [ "$STARY" = none ] && PIERWSZY=1
if WYNIK=$(ZRODLO="$REPO" bash "$REPO/deploy/instaluj.sh" instaluj --env-ze-stdin < "$ENVF" 2>&1); then
  echo "$WYNIK"
  echo "$NOWY" > "$DIR/.wdrozony"; rm -f "$DIR/.nieudany"
  LOG "wdrożono ${NOWY:0:7}"
else
  echo "$WYNIK"
  echo "$NOWY" > "$DIR/.nieudany"
  ntfy "$TOPIC" "OKI: instalacja przerwana" "Nic nie zostało zmienione na serwerze.
$(echo "$WYNIK" | tail -12)"
  LOG "instalacja nieudana – czekam na kolejny commit"
  exit 1
fi

# --- 3) Plan na żądanie / pierwsza instalacja ---------------------------------
WP="$REPO/deploy/wymus-plan.txt"
HASH=$( [ -f "$WP" ] && sha256sum "$WP" | cut -c1-16 || echo brak )
if [ "$PIERWSZY" = 1 ]; then
  echo "$HASH" > "$DIR/.wymus-plan"
  ntfy "$TOPIC" "OKI: asystent zainstalowany ✅" "Asystent działa na serwerze. Sprawdza strategię w dni robocze o 8:15.
Za chwilę przyjdzie przykładowy plan zakupów (test powiadomień)."
  bash "$REPO/deploy/instaluj.sh" wymus-plan || true
elif [ "$HASH" != "$(cat "$DIR/.wymus-plan" 2>/dev/null)" ]; then
  echo "$HASH" > "$DIR/.wymus-plan"
  LOG "zmiana wymus-plan.txt – wysyłam plan"
  bash "$REPO/deploy/instaluj.sh" wymus-plan || true
fi
