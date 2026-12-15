#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Asystent OKI – jednorazowy bootstrap synchronizacji na serwerze.
# Uruchamiany z autodeployu Gie-d (deploy.sh). Idempotentny i bezpieczny:
#  - używa wyłącznie: /opt/oki-asystent-sync, oki-asystent-sync.service/.timer
#  - przy jakiejkolwiek kolizji nazw nic nie robi
#  - zawsze kończy się kodem 0 (nie może zepsuć deployu, który go wywołał)
# Właściwa instalacja asystenta dzieje się dopiero w sync.sh (z prywatnego repo).
# ---------------------------------------------------------------------------
set -u
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIR=/opt/oki-asystent-sync
UNIT_DIR=/etc/systemd/system
MARK="# zarzadzane-przez: oki-asystent"
LOG() { echo "   [oki-bootstrap] $*"; }

[ "$(id -u)" -eq 0 ] || { LOG "nie root – pomijam"; exit 0; }
for c in git ssh-keygen ssh curl systemctl; do
  command -v "$c" >/dev/null || { LOG "brak polecenia $c – pomijam"; exit 0; }
done
if [ -e "$DIR" ] && [ ! -f "$DIR/.oki-asystent-sync" ]; then LOG "kolizja: $DIR istnieje – pomijam"; exit 0; fi
for u in service timer; do
  f="$UNIT_DIR/oki-asystent-sync.$u"
  if [ -e "$f" ] && ! grep -qF "$MARK" "$f"; then LOG "kolizja: $f – pomijam"; exit 0; fi
done

install -d -m 700 "$DIR" && touch "$DIR/.oki-asystent-sync"
[ -f "$DIR/deploy_key" ] || ssh-keygen -q -t ed25519 -N "" -C "oki-asystent@$(hostname)" -f "$DIR/deploy_key"
[ -f "$DIR/sync.sh" ] || install -m 700 "$ROOT/deploy/oki-sync.sh" "$DIR/sync.sh"

if [ ! -f "$UNIT_DIR/oki-asystent-sync.timer" ]; then
  cat > "$UNIT_DIR/oki-asystent-sync.service" <<UNIT
$MARK
[Unit]
Description=Asystent OKI – synchronizacja z GitHuba (pull)
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
ExecStart=/bin/bash $DIR/sync.sh
TimeoutStartSec=15min
UNIT
  cat > "$UNIT_DIR/oki-asystent-sync.timer" <<UNIT
$MARK
[Unit]
Description=Asystent OKI – synchronizacja co 5 minut

[Timer]
OnActiveSec=30s
OnBootSec=3min
OnUnitActiveSec=5min
Unit=oki-asystent-sync.service

[Install]
WantedBy=timers.target
UNIT
  systemctl daemon-reload
  systemctl enable --now oki-asystent-sync.timer >/dev/null 2>&1 && LOG "timer synchronizacji włączony" || LOG "nie udało się włączyć timera"
else
  LOG "już zainstalowany"
fi
exit 0
