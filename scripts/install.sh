#!/usr/bin/env bash
set -euo pipefail

# GUI apps get a minimal PATH from launchd — add Homebrew & common bins
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

log() { echo "[devstack] $*"; }

OS="$(uname -s)"

# Install Homebrew (macOS only)
if [ "$OS" = "Darwin" ] && ! command -v brew &>/dev/null; then
  log "Installing Homebrew..."
  NONINTERACTIVE=1 /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
fi

# Install Podman
if ! command -v podman &>/dev/null; then
  log "Installing Podman..."
  if [ "$OS" = "Darwin" ]; then
    brew install podman podman-compose
  elif [ "$OS" = "Linux" ]; then
    sudo apt update && sudo apt install -y podman podman-compose
  fi
fi

# Init Podman machine (macOS only)
if [ "$OS" = "Darwin" ]; then
  if ! podman machine inspect devstack &>/dev/null 2>&1; then
    log "Initializing Podman machine..."
    TOTAL_RAM=$(sysctl -n hw.memsize 2>/dev/null | awk '{print $1/1024/1024/1024}')
    VM_RAM=$((TOTAL_RAM / 4))
    VM_CPUS=$(sysctl -n hw.ncpu 2>/dev/null)
    VM_CPUS=$((VM_CPUS / 2))

    podman machine init \
      --cpus "$VM_CPUS" \
      --memory "$((VM_RAM * 1024))" \
      --disk-size 50 \
      --rootful=false \
      --user-mode-networking \
      devstack
  fi

  if ! podman machine info --format json 2>/dev/null | grep -q '"Running": true'; then
    log "Starting Podman machine..."
    podman machine start devstack
  fi
fi

# Install dnsmasq (macOS)
if [ "$OS" = "Darwin" ] && ! command -v dnsmasq &>/dev/null; then
  log "Installing dnsmasq for .test domains..."
  brew install dnsmasq
  echo 'address=/.test/127.0.0.1' | sudo tee /usr/local/etc/dnsmasq.d/test.conf >/dev/null 2>&1 || true
  sudo mkdir -p /etc/resolver
  echo 'nameserver 127.0.0.1' | sudo tee /etc/resolver/test >/dev/null 2>&1 || true
  brew services restart dnsmasq 2>/dev/null || true
fi

log "Devstack dependencies installed successfully."
