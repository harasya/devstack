# Release v1.0.0 Checklist

## Prerequisites

- [ ] GitHub repository: `github.com/devstack/devstack`
- [ ] GitHub token with `repo` scope (for actions + releases)
- [ ] Homebrew tap repository: `github.com/devstack/homebrew-tap`
- [ ] Apple Developer account ($99/yr) — optional, for code signing
- [ ] Domain `devstack.app` (optional)

---

## Step 1: Push to GitHub

```bash
git remote add origin https://github.com/devstack/devstack.git
git push -u origin main
git tag v1.0.0
git push origin v1.0.0
```

## Step 2: GitHub Actions Build

Push tag `v1.0.0` → GitHub Actions akan build:

| Platform | Runner | Artifact |
|---|---|---|
| macOS ARM | `macos-latest` | `.dmg` |
| macOS Intel | `macos-13` | `.dmg` |
| Linux | `ubuntu-latest` | `.AppImage` + `.deb` |
| Windows | `windows-latest` | `.msi` |

Check: https://github.com/devstack/devstack/actions

## Step 3: Create Release

GitHub Actions akan auto-create release via `softprops/action-gh-release`.

Manual fallback:
```bash
gh release create v1.0.0 \
  src-tauri/target/release/bundle/dmg/Devstack_1.0.0_aarch64.dmg \
  --title "Devstack v1.0.0" \
  --notes "First public release"
```

## Step 4: Homebrew Cask

Create tap repo:
```bash
# Create github.com/devstack/homebrew-tap
git clone https://github.com/devstack/homebrew-tap
cp Devstack/.homebrew-tap/devstack.rb homebrew-tap/Casks/devstack.rb
cd homebrew-tap
# Update SHA256 for each platform
# macOS ARM:
shasum -a 256 Devstack_1.0.0_aarch64.dmg
# macOS Intel:
shasum -a 256 Devstack_1.0.0_x86_64.dmg
```

Update the formula with correct SHA256, then:
```bash
git add Casks/devstack.rb
git commit -m "Devstack v1.0.0"
git push
```

Install test:
```bash
brew tap devstack/devstack
brew install --cask devstack
```

## Step 5: Verify

- [ ] `brew install --cask devstack` works
- [ ] App opens without Gatekeeper block (xattr applied automatically)
- [ ] Dashboard loads with services
- [ ] Add project works
- [ ] Start/Stop/Restart works
- [ ] Docker compose generated correctly

## Step 6: Announce

- [ ] Blog post / Twitter / LinkedIn
- [ ] Reddit r/webdev, r/laravel, r/node

---

## Build Artifacts (macOS ARM)

| File | Size |
|---|---|
| `Devstack.app` | 12 MB |
| `Devstack_1.0.0_aarch64.dmg` | 3.5 MB |
| Binary (`devstack`) | 12 MB |

## Requirements

| OS | Version |
|---|---|
| macOS | 13.0+ (Ventura) |
| Linux | Ubuntu 20.04+, Fedora 38+ |
| Windows | 10+ (via WSL2) |
| RAM | 8GB minimum, 16GB recommended |
| Disk | 20GB free |
