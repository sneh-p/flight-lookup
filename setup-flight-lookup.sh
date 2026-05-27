#!/usr/bin/env bash
#
# setup-flight-lookup.sh
# One-shot environment setup for the FIDS flight-lookup app on a fresh Ubuntu/Debian server.
#
# What it does:
#   1. Updates apt and installs Node.js 22 LTS + npm via NodeSource (reliable on Ubuntu 25.04)
#   2. Installs project dependencies (npm install)
#   3. Builds the Next.js production bundle (npm run build)
#   4. Installs a systemd service so the app survives reboots
#   5. Starts the service and prints the URL
#
# Usage:
#   chmod +x setup-flight-lookup.sh
#   sudo ./setup-flight-lookup.sh
#
# Re-run-safe: every step is idempotent.

set -euo pipefail

APP_DIR="${APP_DIR:-/root/flight-lookup}"
APP_PORT="${APP_PORT:-3000}"
APP_HOST="${APP_HOST:-0.0.0.0}"
NODE_MAJOR="${NODE_MAJOR:-22}"
SERVICE_NAME="flight-lookup"

# --------------------------------------------------------------------------
log()  { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
ok()   { printf '\033[1;32m✓ %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m! %s\033[0m\n' "$*"; }
die()  { printf '\033[1;31m✗ %s\033[0m\n' "$*" >&2; exit 1; }

require_root() {
  [ "$(id -u)" -eq 0 ] || die "Run as root (sudo $0)"
}

# --------------------------------------------------------------------------
# Step 1: sanity checks
# --------------------------------------------------------------------------
require_root

log "Step 1/5 — Sanity checks"
[ -d "$APP_DIR" ] || die "App dir not found: $APP_DIR  (set APP_DIR=... to override)"
[ -f "$APP_DIR/package.json" ] || die "$APP_DIR/package.json missing — is this the flight-lookup project?"
ok "App dir: $APP_DIR"

# --------------------------------------------------------------------------
# Step 2: install Node.js + npm
# --------------------------------------------------------------------------
log "Step 2/5 — Installing Node.js $NODE_MAJOR + npm"

if command -v node >/dev/null 2>&1 && node -v | grep -q "^v${NODE_MAJOR}\."; then
  ok "Node $(node -v) already installed"
else
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -y >/dev/null
  apt-get install -y ca-certificates curl gnupg >/dev/null

  # NodeSource repo for Node 22
  install -d /etc/apt/keyrings
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key \
    | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg
  chmod a+r /etc/apt/keyrings/nodesource.gpg

  echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_${NODE_MAJOR}.x nodistro main" \
    > /etc/apt/sources.list.d/nodesource.list

  apt-get update -y >/dev/null
  apt-get install -y nodejs

  ok "Installed Node $(node -v), npm $(npm -v)"
fi

# --------------------------------------------------------------------------
# Step 3: npm install
# --------------------------------------------------------------------------
log "Step 3/5 — Installing project dependencies"
cd "$APP_DIR"

if [ -d node_modules ] && [ "$(find node_modules -maxdepth 1 -type d | wc -l)" -gt 50 ]; then
  ok "node_modules already populated — running npm install --no-audit --no-fund to reconcile"
else
  warn "Fresh node_modules install (this may take a few minutes)"
fi

npm install --no-audit --no-fund
ok "Dependencies ready"

# --------------------------------------------------------------------------
# Step 4: production build
# --------------------------------------------------------------------------
log "Step 4/5 — Building production bundle"
npm run build
ok "Build complete — .next/ generated"

# --------------------------------------------------------------------------
# Step 5: systemd service
# --------------------------------------------------------------------------
log "Step 5/5 — Installing systemd service: $SERVICE_NAME.service"

cat > /etc/systemd/system/${SERVICE_NAME}.service <<EOF
[Unit]
Description=FIDS Flight Lookup (Next.js)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=${APP_DIR}
Environment=NODE_ENV=production
Environment=HOST=${APP_HOST}
Environment=PORT=${APP_PORT}
ExecStart=/usr/bin/npm run start -- -H ${APP_HOST} -p ${APP_PORT}
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable "$SERVICE_NAME" >/dev/null 2>&1
systemctl restart "$SERVICE_NAME"

# Give it a moment to start
sleep 3

if systemctl is-active --quiet "$SERVICE_NAME"; then
  ok "Service is active"
else
  warn "Service not active yet — check: journalctl -u $SERVICE_NAME -n 50 --no-pager"
fi

# --------------------------------------------------------------------------
# Done
# --------------------------------------------------------------------------
IP=$(hostname -I | awk '{print $1}')
cat <<EOF

────────────────────────────────────────────────────────────────
✓ Deployment complete.

  URL:        http://${IP}:${APP_PORT}/
  Service:    systemctl status ${SERVICE_NAME}
  Logs:       journalctl -u ${SERVICE_NAME} -f
  Restart:    systemctl restart ${SERVICE_NAME}
  Stop:       systemctl stop ${SERVICE_NAME}
────────────────────────────────────────────────────────────────
EOF
