#!/bin/sh
# thClaws deploy — pull → build → snapshot old binary → stop → copy → start → verify
# Usage: bash scripts/deploy.sh          (from the AIOS-repo root or the fork dir)
# Safe to re-run. Kills any live thClaws session — run in a dedicated terminal.

set -e
FORK_DIR="/SINGULARITY/AIOS-repo/thclaws"
BIN_SRC="$FORK_DIR/target/release/thclaws"
BIN_DST="/usr/local/bin/thclaws"
SERVICE="thclaws"

cd "$FORK_DIR"

echo "== 1/6 git pull =="
export $(grep -E '^GIT_PAT=' /SINGULARITY/.env)
git -c credential.helper= pull --ff-only origin upgrade/v0.60.0

echo "== 2/6 release build (this is the long step, 10-20 min) =="
"$HOME/.cargo/bin/cargo" build --release --features gui

echo "== 3/6 snapshot old binary =="
if [ -f "$BIN_DST" ]; then
    STAMP=$(date +%Y%m%d-%H%M)
    sudo cp "$BIN_DST" "${BIN_DST}.bak-${STAMP}"
    echo "snapshot: ${BIN_DST}.bak-${STAMP}"
else
    echo "no existing binary to snapshot"
fi

echo "== 4/6 stop service =="
sudo systemctl stop "$SERVICE"

echo "== 5/6 install new binary =="
sudo cp "$BIN_SRC" "$BIN_DST"

echo "== 6/6 start + verify =="
sudo systemctl start "$SERVICE"
sleep 5
systemctl is-active "$SERVICE"
"$BIN_DST" --version
curl -fsS -o /dev/null -w "https :8443 -> %{http_code}\n" https://127.0.0.1:8443/ -k || \
    curl -fsS -o /dev/null -w "http  :8443 -> %{http_code}\n" http://127.0.0.1:8443/ || \
    echo "WARN: web UI not answering on 8443 yet — check 'journalctl -u thclaws -n 50'"
echo "DONE. Old binary kept as ${BIN_DST}.bak-* (list: ls -la ${BIN_DST}.bak-*)"
