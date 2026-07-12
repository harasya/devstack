# Monetization

## Model: Open Core

| Fitur | Free | Pro ($29) |
|---|---|---|
| Project | 1 project | Unlimited |
| Web Server | Pilih 1 (Apache/Nginx) | Keduanya + switch |
| Database | 1 (MySQL/MariaDB) | All + NoSQL |
| Git integration | Manual clone | Auto clone + setup |
| Custom PHP extensions | ❌ | ✅ |
| Terminal panel | ❌ | ✅ |
| phpMyAdmin/Mailpit | ✅ | ✅ |
| Multi PHP version | ❌ | ✅ |
| Priority support | ❌ | ✅ |

## Pricing

- **One-time purchase**: $29
- **With 1 year updates**: $49
- **Enterprise** (perusahaan >10 dev): $99/user/tahun

## Payment

**LemonSqueezy** — rekomendasi karena:
- Handle tax globally (Sales tax, VAT, GST)
- Support Stripe + PayPal
- License key generation built-in
- Checkout page hosted
- Payout ke rekening Indonesia

**Alternatif:**
- Gumroad — lebih simpel, fee lebih tinggi
- Stripe langsung — perlu handle tax sendiri

## License Key Flow

```
User klik "Upgrade to Pro"
  → Redirect ke LemonSqueezy checkout
  → Bayar $29
  → Terima email + license key
  → Buka Devstack → Settings → License
  → Paste license key
  → Verify via API → unlock Pro

Offline mode:
  → Key diverifikasi online pertama kali
  → Hash + timestamp disimpan local
  → Cache berlaku 30 hari
  → Setelah 30 hari tanpa online check → downgrade ke Free
```

## Trial

- **14 hari** full features (termasuk Pro)
- Trial start date disimpan di Keychain (macOS) / file config
- Honest system + file-based (delete ~/.devstack reset trial)
- Untuk v1 cukup honor system

## Business Model

```
Revenue streams:
  ├── Pro license (one-time + update subscription)
  ├── Enterprise license (per-seat annual)
  └── Future: Hosted cloud version (Devstack Cloud)

Cost structure:
  ├── GitHub hosting (free)
  ├── LemonSqueezy fee (~5% + $0.50)
  ├── Website domain ($10/yr)
  └── Apple Developer ($0 — skip signing di v1)
```
