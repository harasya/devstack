# Devstack — Build & Release Process

## Prerequisites

### System Requirements

| Requirement | Version | Notes |
|---|---|---|
| Node.js | 20+ | For frontend build |
| npm | 10+ | Package manager |
| Rust | 1.97+ | Backend toolchain |
| Cargo | 1.97+ | Rust package manager |
| Podman | Latest | Container runtime |
| Homebrew | Latest | macOS package manager |
| Xcode CLT | Latest | macOS build tools |

### Installation

```bash
# Install Node.js (via nvm or Homebrew)
brew install node@20

# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source ~/.cargo/env

# Install Podman
brew install podman

# Install Tauri CLI
cargo install tauri-cli

# Install project dependencies
cd ~/Devstack
npm install
```

## Development

### Run Dev Server

```bash
# Terminal 1: Frontend (Vite)
npm run dev

# Terminal 2: Backend (Tauri)
cargo tauri dev
```

### Run Tests

```bash
# E2E tests (Playwright)
npx playwright test

# With UI mode
npx playwright test --ui
```

### Type Check

```bash
# TypeScript
npx tsc --noEmit

# Rust
cargo check
```

### Lint

```bash
# TypeScript/React
npx eslint src/

# Rust
cargo clippy
```

## Build

### Frontend Build

```bash
npm run build
```

Output: `dist/` directory with optimized React app.

### Backend Build

```bash
# Debug build
cargo build

# Release build (optimized)
cargo build --release
```

Output: `src-tauri/target/release/devstack` binary (~16 MB).

### Full App Build

```bash
# Build frontend + backend + bundle
cargo tauri build
```

Outputs:
- `src-tauri/target/release/bundle/macos/Devstack.app` — App bundle
- `src-tauri/target/release/bundle/dmg/Devstack_1.0.0_aarch64.dmg` — DMG installer (~5.3 MB)

## Distribution

### macOS (Brew Cask)

1. **Build DMG:**
   ```bash
   cargo tauri build
   ```

2. **Create release on GitHub:**
   ```bash
   gh release create v1.0.0 \
     --title "Devstack v1.0.0" \
     --notes "Initial release" \
     src-tauri/target/release/bundle/dmg/Devstack_1.0.0_aarch64.dmg
   ```

3. **Update cask formula:**
   ```ruby
   # Casks/devstack.rb
   cask "devstack" do
     version "1.0.0"
     sha256 "<sha256_of_dmg>"
     url "https://github.com/harasya/devstack/releases/download/v#{version}/Devstack_#{version}_aarch64.dmg"
     name "Devstack"
     desc "Local web development environment manager"
     homepage "https://github.com/harasya/devstack"

     app "Devstack.app"

     postflight do
       system_command "/usr/bin/xattr",
                      args: ["-rc", "#{appdir}/Devstack.app"],
                      sudo: false
     end
   end
   ```

4. **Install:**
   ```bash
   brew install --cask devstack
   ```

### Linux (AppImage / deb)

```bash
# Build AppImage
cargo tauri build --bundles appimage

# Build deb
cargo tauri build --bundles deb
```

### Windows (MSI / NSIS)

```bash
# Build MSI
cargo tauri build --bundles msi

# Build NSIS
cargo tauri build --bundles nsis
```

## Release Checklist

### Pre-Release

- [ ] All 25 E2E tests passing
- [ ] Zero TypeScript errors (`npx tsc --noEmit`)
- [ ] Zero Rust warnings (`cargo clippy`)
- [ ] Version bumped in `package.json` and `Cargo.toml`
- [ ] `update.json` updated with new version
- [ ] CHANGELOG.md updated
- [ ] Documentation updated

### Release

- [ ] Build DMG: `cargo tauri build`
- [ ] Test DMG installation on clean machine
- [ ] Create GitHub release with DMG
- [ ] Update cask formula
- [ ] Test `brew install --cask devstack`
- [ ] Update `update.json` on main branch

### Post-Release

- [ ] Verify auto-updater works
- [ ] Monitor GitHub issues
- [ ] Update social media / announcements

## Version Management

### Files to Update

| File | Field | Example |
|---|---|---|
| `package.json` | `version` | `"1.0.0"` |
| `src-tauri/Cargo.toml` | `version` | `"1.0.0"` |
| `src-tauri/tauri.conf.json` | `version` | `"1.0.0"` |
| `update.json` | `version` | `"1.0.0"` |

### Update Manifest (`update.json`)

```json
{
  "version": "1.0.0",
  "notes": "Initial release",
  "pub_date": "2026-01-01T00:00:00Z",
  "platforms": {
    "darwin-aarch64": {
      "signature": "<signature>",
      "url": "https://github.com/harasya/devstack/releases/download/v1.0.0/Devstack_1.0.0_aarch64.dmg"
    }
  }
}
```

## Signing (Future)

### macOS Code Signing

```bash
# Sign app bundle
codesign --deep --force --verify --verbose \
  --sign "Developer ID Application: Your Name" \
  src-tauri/target/release/bundle/macos/Devstack.app

# Notarize
xcrun notarytool submit \
  src-tauri/target/release/bundle/dmg/Devstack_1.0.0_aarch64.dmg \
  --apple-id "your@email.com" \
  --team-id "TEAMID" \
  --password "app-specific-password" \
  --wait
```

### Windows Code Signing

```bash
# Sign with certificate
signtool sign /fd SHA256 /a /f certificate.pfx /p password \
  src-tauri/target/release/bundle/msi/Devstack_1.0.0_x64_en-US.msi
```

## CI/CD Pipeline

### GitHub Actions (`.github/workflows/release.yml`)

```yaml
name: Release
on:
  push:
    tags:
      - 'v*'

jobs:
  build:
    strategy:
      matrix:
        os: [macos-14, ubuntu-latest, windows-latest]
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Setup Rust
        uses: actions-rs/toolchain@v1
        with:
          toolchain: stable

      - name: Install dependencies
        run: npm ci

      - name: Build frontend
        run: npm run build

      - name: Build Tauri app
        run: cargo tauri build

      - name: Upload artifacts
        uses: actions/upload-artifact@v4
        with:
          name: ${{ matrix.os }}-bundle
          path: src-tauri/target/release/bundle/

  release:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/download-artifact@v4
        with:
          pattern: '*-bundle'
          path: artifacts/

      - name: Create release
        uses: softprops/action-gh-release@v1
        with:
          files: artifacts/**/*
          generate_release_notes: true
```

## Build Artifacts

| Platform | Artifact | Size | Path |
|---|---|---|---|
| macOS ARM | `.dmg` | ~5.3 MB | `src-tauri/target/release/bundle/dmg/` |
| macOS ARM | `.app` | ~20 MB | `src-tauri/target/release/bundle/macos/` |
| Linux | `.AppImage` | ~25 MB | `src-tauri/target/release/bundle/appimage/` |
| Linux | `.deb` | ~15 MB | `src-tauri/target/release/bundle/deb/` |
| Windows | `.msi` | ~18 MB | `src-tauri/target/release/bundle/msi/` |
| Windows | `.exe` | ~16 MB | `src-tauri/target/release/bundle/nsis/` |

## Troubleshooting

### Build Fails: Rust Not Found

```bash
# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source ~/.cargo/env
```

### Build Fails: Node Modules

```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
```

### Build Fails: Podman Not Running

```bash
# Start Podman machine
podman machine start
```

### DMG Not Opening

```bash
# Remove quarantine attribute
xattr -rc /Applications/Devstack.app
```

### Tests Failing: Port 1420 In Use

```bash
# Kill existing dev server
lsof -ti:1420 | xargs kill -9
```
