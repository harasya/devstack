#!/usr/bin/env bash
set -euo pipefail

# GUI apps get a minimal PATH from launchd — add Homebrew & common bins
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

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
    TOTAL_RAM=$(sysctl -n hw.memsize 2>/dev/null | awk '{printf "%.1f", $1/1024/1024/1024}')
    PAGE_SIZE=$(sysctl -n vm.pagesize 2>/dev/null || echo 4096)
    FREE_RAM=$(vm_stat 2>/dev/null | awk -v ps="$PAGE_SIZE" '
      /Pages free/        { f=$3 }
      /Pages inactive/    { i=$3 }
      /Pages speculative/ { s=$3 }
      END {
        gsub(/\./,"",f); gsub(/\./,"",i); gsub(/\./,"",s);
        printf "%.1f", (f+i+s)*ps/1024/1024/1024
      }')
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

# Podman version
PODMAN_VERSION="null"
if command -v podman &>/dev/null; then
  PV=$(podman --version 2>/dev/null | awk '{print $3}')
  if [ -n "$PV" ]; then
    PODMAN_VERSION="\"$PV\""
  fi
fi

# Check Podman machine (any machine, not just one named "devstack")
PODMAN_MACHINE_STATUS="not_initialized"
if command -v podman &>/dev/null; then
  MACHINE_INFO=$(podman machine info --format json 2>/dev/null || echo "")
  if echo "$MACHINE_INFO" | grep -q '"MachineState": "Running"'; then
    PODMAN_MACHINE_STATUS="running"
  elif echo "$MACHINE_INFO" | grep -q '"NumberOfMachines": [1-9]'; then
    PODMAN_MACHINE_STATUS="stopped"
  elif podman machine list 2>/dev/null | tail -n +2 | grep -q .; then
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

# Build JSON arrays
MISSING_DEPS_JSON="["
first=1
for dep in $MISSING_DEPS; do
  if [ $first -eq 1 ]; then first=0; else MISSING_DEPS_JSON+=","; fi
  MISSING_DEPS_JSON+="\"$dep\""
done
MISSING_DEPS_JSON+="]"

PORT_CONFLICTS_JSON="["
first=1
for port in $PORT_CONFLICTS; do
  if [ $first -eq 1 ]; then first=0; else PORT_CONFLICTS_JSON+=","; fi
  PORT_CONFLICTS_JSON+="$port"
done
PORT_CONFLICTS_JSON+="]"

# Output JSON (single object)
cat <<EOF
{
  "os": "$OS",
  "arch": "$ARCH",
  "ram_total_gb": $TOTAL_RAM,
  "ram_free_gb": $FREE_RAM,
  "disk_free": "$FREE_DISK",
  "podman_version": $PODMAN_VERSION,
  "podman_machine": "$PODMAN_MACHINE_STATUS",
  "missing_deps": $MISSING_DEPS_JSON,
  "port_conflicts": $PORT_CONFLICTS_JSON,
  "dnsmasq_installed": $DNSMASQ_INSTALLED
}
EOF
