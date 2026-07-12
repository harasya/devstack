# Devstack

Local web development environment manager — modern alternative to XAMPP/MAMP.

Built with **Podman** + **Tauri** + **React**.

## Features

- **Web Servers**: Apache & Nginx (switch or both)
- **PHP**: Multi-version (8.1, 8.2, 8.3)
- **Databases**: MySQL, MariaDB, MongoDB, Redis
- **Tools**: phpMyAdmin, Mailpit
- **Projects**: Auto-detect Laravel, WordPress, Node.js, more
- **DNS**: Auto `.test` domains via dnsmasq
- **Git**: Clone + auto-setup from repositories

## Quick Start

```bash
brew tap devstack/devstack
brew install --cask devstack

# Open app → auto-install dependencies
# Add project → start coding
```

## License

Proprietary — see [LICENSE](LICENSE).
