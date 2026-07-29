# Devstack

Local web development environment manager — modern alternative to XAMPP/MAMP.

Built with **Podman** + **Tauri** + **React**.

## Features

- **Web Servers**: Apache & Nginx (switch or both)
- **PHP**: Multi-version (8.1, 8.2, 8.3)
- **Databases**: MySQL, MariaDB, MongoDB, Redis
- **Tools**: phpMyAdmin, Mailpit
- **Projects**: Auto-detect Laravel, WordPress, Node.js, more
- **DNS**: Auto `.test` domains via dnsmaq
- **Git**: Clone + auto-setup from repositories
- **AI Profiles** *(VS Code extension)* — manage opencode API profiles, launch with one click

## Quick Start

```bash
brew tap devstack/devstack
brew install --cask devstack

# Open app → auto-install dependencies
# Add project → start coding
```

## VS Code Extension

[AI Profiles for Devstack](vscode-extension/) is a companion extension that lets you manage multiple opencode profiles and launch sessions directly from VS Code. Available on [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=harasya.ai-profiles) and [Open VSX](https://open-vsx.org/extension/harasya/ai-profiles).

## License

Proprietary — see [LICENSE](LICENSE).
