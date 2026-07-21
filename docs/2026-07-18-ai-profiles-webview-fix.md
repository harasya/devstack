# AI Profiles VS Code Extension — Webview `document.write` Bugfix

**Tanggal**: 2026-07-18
**Versi**: 1.0.10 (terbit di Open VSX: https://open-vsx.org/extension/harasya/ai-profiles)

---

# ADDENDUM — Snake_case data bug (1.0.11 → 1.0.16)

## 1.0.11–1.0.15: `model_id` / `primaryModelId`
- **Masalah**: `profiles.json` (ditulis Devstack desktop app) pakai **snake_case**
  (`model_id`, `api_key`, `project_path`, `created_at`, `last_used`, `custom_*_name`).
  Tapi interface `Profile` di extension pakai **camelCase** (`modelId`, `apiKey`, ...).
  → `primaryModelId` (yang baca `p.modelId`) selalu kosong → fitur Run/launch mogok.
- **Solusi 1.0.15**: `primaryModelId` dibaca dari `model_id` snake_case;
  `profileStore._migrateProfiles` + `resolveModelId` auto-isi `model_id` dari
  jsonc (`provider.<key>.models`) → CLI `opencode models <provider>` → `HARDCODED_DEFAULTS`.

## 1.0.16: `options:{}` kosong di OPENCODE_CONFIG_CONTENT (BELUM SELESAI DI DOKUMEN SEBELUMNYA)
- **Root cause**: `buildConfigContent` baca `profile.apiKey` (camelCase) tapi data pakai
  `api_key`. → `options: { apiKey: undefined }` → JSON.stringify buang → `options:{}`.
  Akibatnya API key tidak disuntik ke config (meski opencode ambil dari auth.json,
  command jadi rapuh & `-m` flag tetap diabaikan jika key tidak tersedia).
- **Solusi 1.0.16**: tambah helper casing-agnostic di `types.ts`:
  `apiKeyOf`, `projectPathOf`, `customProviderNameOf`, `customEnvVarNameOf`,
  `lastUsedOf`, `createdAtOf`. Semua pembacaan field dipaksa lewat helper ini.
  `profileStore.add/markUsed` sekarang tulis **snake_case** (`created_at`, `last_used`)
  agar konsisten dengan Devstack app (helper tetap baca dua-duanya).
- **Verifikasi 1.0.16**: `buildConfigContent(opencode-go-unu)` →
  `{"model":"opencode-go-unu/deepseek-v4-flash","provider":{"opencode-go-unu":{"options":{"apiKey":"sk-..."}}}}`
  → `options` berisi apiKey benar.

## Flag `-m` (launch model)
- opencode **mengabaikan `OPENCODE_CONFIG_CONTENT`** untuk model; extension harus
  menyuntik `-m "<provider/model>"` di `terminalLauncher.ts` (diverifikasi via `opencode --help`).
- Urutan command: `export ... && cd "<projectPath>" && opencode -m "<provider/model>"`.

## 1.0.17: opencode TUI tetap pakai model terakhir (FIX TUNTAS)
- **Masalah**: command sudah benar (`-m "opencode-go-unu/deepseek-v4-flash"` +
  `OPENCODE_CONFIG_CONTENT` berisi `apiKey`), TAPI opencode TUI **tetap pakai
  model/provider terakhir**. Penyebab: **`-m` HANYA berlaku untuk `opencode run`
  (non-interactive)**, bukan TUI `opencode`. Dan `OPENCODE_CONFIG_CONTENT` juga
  diabaikan untuk model.
- **Solusi 1.0.17**: tulis **temp `opencode.jsonc`** di
  `~/.ai-profiles/run/<profileId>/opencode.jsonc` berisi `{ model, provider.<name>.options.apiKey }`
  (plus `baseURL` kalau ada). Launch TUI dari direktori itu (`cd <runDir> && opencode`)
  → opencode merge config lokal → model terpilih aktif. Flag `-m` tetap disertakan
  (berguna bila user pakai `opencode run`).
- **Verifikasi**: `opencode models` dari dir ber-config custom → config dibaca
  (tidak error). Temp config tertulis dengan `model` + `apiKey` benar.
- **Catatan**: temp config plaintext berisi apiKey di `~/.ai-profiles/run/` — sama
  risikonya dengan `auth.json`; bisa diperketat nanti (mis. jangan tulis apiKey kalau
  sudah ada di `auth.json`).

## 1.0.18: Multi-key untuk provider BUILT-IN `opencode-go` (FITUR, bukan bug)
- **Konteks**: `opencode-go` adalah provider **built-in** opencode → baca API key dari
  `~/.local/share/opencode/auth.json["opencode-go"].key`. User punya 2 key berbeda
  (NEXMEDIS & UNU) ke server yang SAMA, mau switch lewat profil berbeda di extension.
- **Masalah sebelumnya**: user bikin `opencode-go-unu` di jsonc+auth.json → opencode
  bilang `Provider not found` (bukan built-in). Temp config / `-m` tidak menolong karena
  opencode TUI abaikan keduanya untuk provider built-in; yang dipakai adalah key di auth.json.
- **Solusi 1.0.18**: `terminalLauncher.applyOpencodeGoKey(profile)` — KHUSUS
  `profile.provider === "opencode-go"`, sebelum launch **overwrite**
  `auth.json["opencode-go"].key` dengan `apiKeyOf(profile)`. Maka Run profil UNU
  (yang `provider: opencode-go` + `api_key: <key UNU>`) → auth.json key jadi key UNU
  → opencode ke server dengan key benar. Run profil NEXMEDIS → key balik ke NEXMEDIS.
  auth.json selalu = profil terakhir di-Run (behavior "switch key" yang diinginkan).
- **Data yang harus dibenerin (MANUAL, oleh user)**: di `profiles.json` profil UNU,
  `provider` balik ke `"opencode-go"` (bukan `opencode-go-unu`), `model_id` =
  `"opencode-go/deepseek-v4-flash"`, `api_key` = key UNU. Di `opencode.jsonc` &
  `auth.json` HAPUS entry `opencode-go-unu` (biarkan cuma `opencode-go`).
- **Catatan**: fungsi swap ONLY untuk `opencode-go`; provider lain (deepseek, google,
  kimi, agentrouter) tetap baca dari env/options, tidak disentuh.

## 1.0.19: Label profil di TUI opencode (tanpa edit global jsonc)
- **Tujuan**: pas opencode TUI kebuka & sidebar AI Profiles ditutup, user nggak tau
  ini session UNU apa NEXMEDIS. Mau di TUI ada indikasi jelas.
- **Constraint**: user TIDAK mau edit `~/.config/opencode/opencode.jsonc` (global).
- **Solusi**: `writeRunConfig` untuk provider BUILT-IN `opencode-go` → tulis temp
  config di `~/.ai-profiles/run/<id>/opencode.jsonc` dengan **hanya override `name`**
  dari `profile.name` (mis. `"Opencode (UNU)"`):
  ```jsonc
  { "model": "opencode-go/deepseek-v4-flash",
    "provider": { "opencode-go": { "name": "Opencode (UNU)" } } }
  ```
  opencode baca config cwd → **label TUI jadi "Opencode (UNU)"** (override global
  `name: "Opencode (NEXMEDIS)"`), TANPA sentuh jsonc global. Built-in nggak butuh
  npm/baseURL di temp config (berbeda dgn provider custom yg harus copy definisi
  lengkap — lihat 1.0.17). Key tetap dari `auth.json` (swap 1.0.18).
- **Verifikasi**: `opencode run` dari temp dir dgn `name` override → TIDAK error
  `ProviderNotFound`/`ModelNotFound` (built-in kekenal).

## 1.0.20: Hapus debug log spam di webview
- **Masalah**: `webview.ts` punya `log()` debug leftover yg nge-print
  `script start` + `msg: profiles (7)` berulang ke overlay `#dbg` / DevTools.
- **Fix**: hapus pemanggilan `log("script start")` (line 126) & `log("msg: ...")`
  (line 130), plus hapus definisi fungsi `log()` yg tdk dipakai lagi.
- Tidak ada perubahan fungsional; murni bersihin debug noise.

## Masalah
Webview AI Profiles **kosong total** di Antigravity IDE (VS Code fork):
- Footer kosong, ⌘+D mati, list tidak muncul.
- Console error konsisten:
  `Uncaught SyntaxError: Failed to execute 'write' on 'Document': Invalid or unexpected token`
  (belakangan berubah jadi `Unexpected identifier 'padding'` setelah emoji dihapus).

## Akar Penyebab
Antigravity IDE merender webview extension lewat `document.write('<!DOCTYPE html>...HTML KITA...')`.
HTML webview kita (versi 1.0.4–1.0.9) penuh **tanda kutip (`'` dan `"`)** di atribut HTML
(`class='header'`) dan **inline `<script>`** yang berisi quote. Tanda kutip itu
**memotong string `document.write`** → seluruh HTML gagal di-parse → webview tidak render.

Ini TIDAK terlihat saat dev di VS Code biasa (VS Code escape dengan benar),
tapi Antigravity (swVersion=4, DawnGraphite) memotongnya → bug hanya muncul di sana.

## Solusi (diterapkan di 1.0.10)
Cara resmi VS Code webview — **pisahkan script dari HTML**:
1. **Script dipisah ke `src/webview.ts`** → compile ke `out/webview.js`.
   Di-load via `<script nonce="..." src="${webview.asWebviewUri(...)}">` (eksternal),
   BUKAN inline. Maka tidak ada JS di dalam string `document.write`.
2. **Atribut HTML tanpa quote** — tulis `class=header` bukan `class='header'`
   (HTML5 mengizinkan atribut tanpa quote selama nilainya tidak ada spasi;
   untuk yang butuh spasi pakai entity `&#39;`/`&quot;` dari entity bukan quote aktif).
3. **`localResourceRoots`** diset ke `out/` di `resolveWebviewView` agar `webview.js` bisa di-load.
4. Hapus emoji astral (`🙈`/`👁`/`▶`/`✎`/`✕`) dari webview — ganti teks ASCII.

## Aturan Emas (jangan dilanggar saat edit webview)
- **JANGAN tulis inline `<script>` di `_getHtml`** — selalu pisah ke `src/webview.ts`.
- **JANGAN pakai quote (`'`/`"`) di atribut HTML** dalam string `_getHtml`.
  Kalau wajib, pakai entity `&#39;` / `&quot;`.
- **JANGAN taruh emoji 4-byte** di webview (VS Code `document.write` gagal dengannya).
- Setiap ubah webview: test di **Antigravity IDE** (bukan cuma VS Code), buka DevTools
  dan pastikan TIDAK ada error `Failed to execute 'write'`.

## File Penting
- `src/sidebarWebview.ts` — `_getHtml()` (HTML markup, tanpa quote + `<script src>` eksternal).
- `src/webview.ts` — semua logika JS webview (render, message handler, event listener).
- `tsconfig.json` — `lib` harus `["ES2021","DOM","DOM.Iterable"]` (webview butuh DOM).
- `package.json` — `version` naik tiap rilis; `main: ./out/extension.js`.

## Cara Install (user)
- **Open VSX**: search "AI Profiles for Devstack" → Install (VS Code / VSCodium / Antigravity).
- **VSIX manual**: `code --install-extension ai-profiles-1.0.10.vsix`
- **Antigravity**: `~/.antigravity-ide/antigravity-ide/bin/antigravity-ide --install-extension ai-profiles-1.0.10.vsix --force`

## Cara Build & Publish
```bash
cd devstack/vscode-extension
npm install && npm run compile
npx @vscode/vsce package --allow-missing-repository   # -> ai-profiles-X.Y.Z.vsix
# Publish ke Open VSX lewat Devstack app: Settings -> VS Code Extension -> Build & Publish
```
Naikkan `version` di `package.json` SEBELUM build tiap rilis.
