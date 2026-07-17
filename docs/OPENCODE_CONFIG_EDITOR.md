# OpenCode Config Editor

## Goal
GUI editor untuk mengelola konfigurasi opencode (`~/.config/opencode/opencode.jsonc` dan `~/.local/share/opencode/auth.json`) dari dalam Devstack, sebagai alternatif dari TUI `/models`.

## Relasi kedua file
- **opencode.jsonc**: definisi provider (tanpa API key), MCP server, agents, settings — bisa di-version-control
- **auth.json**: API key per provider, direferensi dari `opencode.jsonc.provider.{key}`
- Keduanya harus diedit bersama agar konfigurasi berfungsi

## Files changed

### Backend (Rust)
- `src-tauri/src/commands/ai_profiles.rs` — Menambah struct dan command:
  - `OpenCodeConfig`, `OpenCodeSettings`, `ProviderConfig`, `ProviderOptions`, `ModelConfig`, `McpConfigEntry`, `AuthEntry`, `OpenCodeData`
  - `read_opencode_data` — Baca kedua file, parse ke struct
  - `save_opencode_data` — Serialize struct, tulis ke kedua file
- `src-tauri/src/lib.rs` — Daftarkan `read_opencode_data` & `save_opencode_data`

### Frontend (TypeScript)
- `src/lib/types.ts` — Menambah tipe `OpenCodeSettings`, `ProviderConfig`, `McpConfigEntry`, `OpenCodeConfig`, `AuthEntry`, `OpenCodeData`
- `src/lib/api.ts` — Menambah `readOpenCodeData()` dan `saveOpenCodeData()`
- `src/components/AiProfiles/OpenCodeConfigModal.tsx` — Modal dengan 3 tab:
  - **General**: default_agent, LSP, formatter, compaction, tool_output
  - **Providers**: List + add/edit/delete (dengan API key dari auth.json)
  - **MCP Servers**: List + add/edit/delete (local/remote, command/url, env vars)
- `src/pages/AiProfilesPage.tsx` — Integrasi tombol "Config" di header

## Struktur Modal
```
┌─ OpenCode Configuration ──────────────────────── [✕] ─┐
│  [General]  [Providers]  [MCP Servers]                 │
│                                                        │
│  (form fields sesuai tab aktif)                        │
│                                                        │
├────────────────────────────────────────────────────────┤
│  [Save Changes]                            [Cancel]    │
└────────────────────────────────────────────────────────┘
```

## Data Flow
1. Buka modal → `read_opencode_data()` → parse JSON → tampilkan form
2. User edit form (add/edit/delete provider, MCP, dll)
3. Save → `save_opencode_data()` → serialize → tulis ke kedua file

## Catatan
- Format `.jsonc` saat ini isinya valid JSON (tanpa comments), jadi aman di-parse/serialize ulang
- API key disimpan di `auth.json` (terpisah dari konfigurasi publik)
- Saat provider dihapus, API key-nya juga ikut terhapus dari `auth.json`
