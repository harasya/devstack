cask "devstack" do
  version "1.0.0"
  sha256 arm:   "3c93ab3a90f2108d547f8906ec2d5bc960291aee4874fc79e46b3e1319eff18e",
          intel: ""

  url "https://github.com/devstack/devstack/releases/download/v#{version}/Devstack_#{version}_#{arch == :arm64 ? 'aarch64' : 'x86_64'}.dmg"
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
    system_command "/usr/bin/xattr",
                   args: ["-rc", "#{appdir}/Devstack.app"]
  end

  uninstall delete: ["#{appdir}/Devstack.app"]

  zap trash: [
    "~/.devstack",
    "~/Devstack/data",
    "~/Devstack/projects",
  ]
end
