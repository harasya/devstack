# Installation

## macOS

```bash
# Via brew cask (recommended)
brew tap devstack/devstack
brew install --cask devstack

# Postflight otomatis menjalankan xattr -rc
# Tidak perlu manual
```

### Manual (tanpa brew)

```bash
# Download dari GitHub Releases
curl -fsSL https://github.com/devstack/devstack/releases/latest/download/devstack-macos.tar.gz

# Extract dan pindahkan ke Applications
tar xzf devstack-macos.tar.gz
mv Devstack.app /Applications/

# Bypass Gatekeeper
xattr -rc /Applications/Devstack.app
```

### Setelah Install

```bash
# Jalankan setup wizard
devstack install

# Atau buka app → otomatis detect + install dependencies:
# - Homebrew (jika belum)
# - Podman
# - podman-compose
# - dnsmasq (untuk .test domain)
# - mkcert (untuk HTTPS)
```

---

## Linux (Ubuntu/Debian)

```bash
# Via Linuxbrew
brew tap devstack/devstack
brew install --cask devstack

# Atau via script
curl -fsSL https://devstack.app/install.sh | bash
```

### Dependencies manual

```bash
# Podman
sudo apt update
sudo apt install podman podman-compose -y

# dnsmasq (opsional, untuk .test domain)
sudo apt install dnsmasq -y
echo 'address=/.test/127.0.0.1' | sudo tee /etc/dnsmasq.d/test.conf
sudo systemctl restart dnsmasq

# mkcert (opsional, untuk HTTPS)
sudo apt install libnss3-tools -y
curl -JLO https://dl.filippo.io/mkcert/latest?for=linux/amd64
chmod +x mkcert-v*-linux-amd64
sudo mv mkcert-v*-linux-amd64 /usr/local/bin/mkcert
mkcert -install
```

---

## Windows

```bash
# Via winget
winget install devstack

# Atau via scoop
scoop bucket add devstack https://github.com/devstack/scoop-bucket
scoop install devstack
```

### Prerequisites (Windows)

1. Install WSL2
   ```powershell
   wsl --install -d Ubuntu
   ```

2. Install Podman di WSL2
   ```bash
   # Di dalam WSL2 Ubuntu
   sudo apt update && sudo apt install podman podman-compose -y
   ```

3. Devstack akan otomatis detect WSL2 dan configure Podman remote

---

## Verifikasi Installasi

```bash
# Cek versi
devstack --version

# Cek system readiness
devstack doctor

# Start devstack
devstack serve
# → Buka http://localhost:9876
```

## System Requirements

| Komponen | Minimum | Recommended |
|---|---|---|
| RAM | 8GB | 16GB |
| Disk | 20GB free | 50GB+ free |
| CPU | 2 cores | 4+ cores |
| OS | macOS 13+, Ubuntu 20.04+, Windows 10+ | Latest |
| Container | Podman 4+ | Podman 5+ |
