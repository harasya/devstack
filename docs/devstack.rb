# Devstack — Brew Cask Formula
# brew tap devstack/devstack
# brew install --cask devstack

cask "devstack" do
  version "1.0.0"
  sha256 ""

  url "https://github.com/devstack/devstack/releases/download/v#{version}/Devstack-#{version}-#{arch == :arm64 ? 'aarch64' : 'x86_64'}-apple-darwin.dmg"
  name "Devstack"
  desc "Local web development environment manager"
  homepage "https://devstack.app"

  livecheck do
    url :url
    strategy :github_latest
  end

  depends_on formula: "podman"
  depends_on formula: "podman-compose"
  depends_on macos: ">= :ventura"

  app "Devstack.app"

  postflight do
    # Bypass Gatekeeper — tidak perlu user manual xattr
    system_command "/usr/bin/xattr",
                   args: ["-rc", "#{appdir}/Devstack.app"]
  end

  uninstall delete: [
    "#{appdir}/Devstack.app",
    "~/.devstack",
  ]

  zap trash: [
    "~/.devstack",
    "~/Devstack/data",
  ]
end
