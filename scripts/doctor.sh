#!/usr/bin/env bash
set -euo pipefail

echo '{"status":"checking","checks":[]}'

# OS Detection
OS="unknown"
case "$(uname -s)" in
  Darwin) OS="macos" ;;
  Linux) OS="linux" ;;
  MINGW*|MSYS*) OS="windows" ;;
esac

ARCH="$(uname -m)"
TOTAL_RAM=0
FREE_RAM=0
FREE_DISK=0

case "$OS" in
  macos)
    TOTAL_RAM=$(sysctl -n hw.memsize 2>/dev/null | awk '{print $1/1024/1024/1024}')
    FREE_RAM=$(vm_stat 2>/dev/null | awk '/free/ {gsub(/\./,""); print $3*4096/1024/1024/1024}')
    FREE_DISK=$(df -h ~ 2>/dev/null | awk 'NR==2 {print $4}')
    ;;
  linux)
    TOTAL_RAM=$(free -g 2>/dev/null | awk '/^Mem:/ {print $2}')
    FREE_RAM=$(free -g 2>/dev/null | awk '/^Mem:/ {print $7}')
    FREE_DISK=$(df -h ~ 2>/dev/null | awk 'NR==2 {print $4}')
    ;;
esac

# Check dependencies
DEPS="podman podman-compose"
MISSING_DEPS=""
for dep in $DEPS; do
  if ! command -v "$dep" &>/dev/null; then
    MISSING_DEPS="$MISSING_DEPS $dep"
  fi
done

# Check Podman machine
PODMAN_MACHINE_STATUS="not_initialized"
if command -v podman &>/dev/null; then
  if podman machine info --format json 2>/dev/null | grep -q '"Running": true'; then
    PODMAN_MACHINE_STATUS="running"
  elif podman machine list 2>/dev/null | grep -q "devstack"; then
    PODMAN_MACHINE_STATUS="stopped"
  fi
fi

# Check port conflicts
PORT_CONFLICTS=""
for port in 80 443 3306 6379 27017 8080 8081; do
  if command -v lsof &>/dev/null; then
    if lsof -i ":$port" >/dev/null 2>&1; then
      PORT_CONFLICTS="$PORT_CONFLICTS $port"
    fi
  fi
done

# Check dnsmasq
DNSMASQ_INSTALLED=false
if command -v dnsmasq &>/dev/null; then
  DNSMASQ_INSTALLED=true
fi

# Check conflicting services
CONFLICTING_SERVICES=""
if [ "$OS" = "macos" ]; then
  if pgrep -x "httpd" >/dev/null 2>&1; then
    CONFLICTING_SERVICES="$CONFLICTING_SERVICES Apache"
  fi
fi

# Output JSON
cat <<EOF
{
  "os": "$OS",
  "arch": "$ARCH",
  "ram_total_gb": $TOTAL_RAM,
  "ram_free_gb": $FREE_RAM,
  "disk_free": "$FREE_DISK",
  "missing_deps": "$MISSING_DEPS",
  "podman_machine": "$PODMAN_MACHINE_STATUS",
  "port_conflicts": "$PORT_CONFLICTS",
  "dnsmasq_installed": $DNSMASQ_INSTALLED,
  "conflicting_services": "$CONFLICTING_SERVICES"
}
EOF
