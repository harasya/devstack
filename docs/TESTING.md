# Devstack — Test Strategy

## Overview

Devstack uses **Playwright** for end-to-end (E2E) testing. Tests run against the Vite dev server in headless Chromium.

- **Framework:** Playwright 1.61.1
- **Browser:** Chromium (headless)
- **Test File:** `e2e/app.spec.ts`
- **Config:** `playwright.config.ts`
- **Status:** 25/25 tests passing

## Setup

```bash
# Install Playwright browsers
npx playwright install chromium

# Run tests
npx playwright test

# Run with UI
npx playwright test --ui

# Run specific test file
npx playwright test e2e/app.spec.ts

# Run in headed mode (see browser)
npx playwright test --headed
```

## Configuration (`playwright.config.ts`)

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:1420',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:1420',
    reuseExistingServer: !process.env.CI,
  },
});
```

## Test Suites

### 1. App Shell (4 tests)

| Test | Description |
|---|---|
| `loads and shows sidebar with Devstack title` | Verifies app loads and sidebar is visible |
| `navigates between pages via sidebar` | Clicks through all 6 pages (Dashboard, Projects, Databases, Deploy, Settings, Logs) |
| `theme toggle changes data-theme attribute` | Verifies `data-theme` attribute on `<html>` |
| `sidebar shows VM status and service count` | Checks VM Running/Stopped + Services count |

### 2. Dashboard (3 tests)

| Test | Description |
|---|---|
| `shows service cards` | Verifies Apache and MySQL cards visible |
| `shows quick actions buttons` | Verifies phpMyAdmin and Mailpit buttons |
| `shows recent logs section` | Verifies Recent Logs heading |

### 3. Projects (4 tests)

| Test | Description |
|---|---|
| `shows project list or empty state` | Shows projects or "No projects yet" |
| `opens Add Project modal` | Clicks Add Project, verifies modal with 3 tabs |
| `template tab shows Laravel/WordPress/Next.js` | Verifies all 3 templates visible |
| `closes modal on backdrop click` | Clicks ✕ button, modal closes |

### 4. Databases (2 tests)

| Test | Description |
|---|---|
| `shows database servers` | Verifies MySQL and MongoDB visible |
| `selecting server shows databases` | Clicks MySQL, shows databases |

### 5. Deploy (2 tests)

| Test | Description |
|---|---|
| `shows VPS config form` | Verifies host input placeholder |
| `shows deploy buttons for projects` | Verifies Deploy button visible |

### 6. Settings (2 tests)

| Test | Description |
|---|---|
| `shows all sections` | Verifies all 10 collapsible sections |
| `theme selector works` | Changes theme to light, verifies `data-theme="light"` |

### 7. Logs (2 tests)

| Test | Description |
|---|---|
| `shows log entries` | Verifies Live/Idle status visible |
| `has filter dropdown and search` | Verifies select and search input |

### 8. Terminal (2 tests)

| Test | Description |
|---|---|
| `opens via Ctrl+J shortcut` | Presses Control+J, verifies terminal input |
| `shows tab bar with + button` | Verifies terminal tab bar visible |

### 9. Keyboard Shortcuts (4 tests)

| Test | Description |
|---|---|
| `Ctrl+1 goes to Dashboard` | Presses Control+1, verifies Dashboard heading |
| `Ctrl+2 goes to Projects` | Presses Control+2, verifies Projects heading |
| `Ctrl+3 goes to Databases` | Presses Control+3, verifies Servers text |
| `Ctrl+5 goes to Settings` | Presses Control+5, verifies Settings heading |

## Critical Test Patterns

### 1. Meta/Cmd Key Handling

**Problem:** Playwright on macOS headless Chromium does NOT support `Meta+*` key combos.

**Solution:** Use `Control+*` in tests. The app handles both via `e.metaKey || e.ctrlKey`.

```typescript
// ❌ WRONG — fails in headless Chromium
await page.keyboard.press("Meta+1");

// ✅ CORRECT — works everywhere
await page.keyboard.press("Control+1");
```

### 2. Strict Mode Violations

**Problem:** `getByText()` throws when multiple elements match.

**Solution:** Use `.first()` or `getByRole()` with specific selectors.

```typescript
// ❌ WRONG — throws if "MySQL" appears multiple times
await expect(page.getByText("MySQL")).toBeVisible();

// ✅ CORRECT — takes first match
await expect(page.getByText("MySQL").first()).toBeVisible();

// ✅ BETTER — use role + name
await expect(page.getByRole("button", { name: /MySQL/i })).toBeVisible();
```

### 3. Waiting for State Changes

**Problem:** UI updates asynchronously after keyboard shortcuts.

**Solution:** Add `waitForTimeout()` after key presses.

```typescript
await page.keyboard.press("Control+1");
await page.waitForTimeout(500); // Wait for navigation
await expect(page.getByRole("heading", { name: /Dashboard/i })).toBeVisible();
```

### 4. Modal Testing

**Problem:** Modal overlay and content are separate elements.

**Solution:** Test both opening and closing.

```typescript
// Open
await page.getByRole("button", { name: /Add Project/i }).click();
await expect(page.getByRole("heading", { name: /Add Project/i })).toBeVisible();

// Close via ✕ button
await page.getByRole("button", { name: /✕/i }).click();
await expect(page.getByRole("heading", { name: /Add Project/i })).not.toBeVisible();
```

### 5. Theme Testing

**Problem:** Theme changes `data-theme` attribute on `<html>`.

**Solution:** Check attribute value after change.

```typescript
const select = page.locator("select").first();
await select.selectOption("light");
await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
await select.selectOption("dark");
await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
```

## Test Data

Tests run against the Vite dev server which serves the React app with **mock data** from the Zustand store. No backend (Tauri/Rust) is required for E2E tests.

Mock data includes:
- 8 services (Apache, Nginx, MySQL, MariaDB, MongoDB, Redis, Mailpit, phpMyAdmin)
- 3 database servers with sample databases
- 2 sample projects (laravel-app, nuxt-blog)
- 10 sample log entries

## CI/CD

```yaml
# .github/workflows/test.yml
name: E2E Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npx playwright test
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
```

## Coverage Goals

| Area | Current | Target |
|---|---|---|
| App Shell | 4 tests | ✅ Complete |
| Dashboard | 3 tests | ✅ Complete |
| Projects | 4 tests | ✅ Complete |
| Databases | 2 tests | ⚠️ Add query runner test |
| Deploy | 2 tests | ⚠️ Add VPS config test |
| Settings | 2 tests | ✅ Complete |
| Logs | 2 tests | ⚠️ Add filter test |
| Terminal | 2 tests | ✅ Complete |
| Keyboard | 4 tests | ✅ Complete |
| **Total** | **25 tests** | **30+ tests** |

## Future Tests

- [ ] Query runner execution and results display
- [ ] VPS config form validation
- [ ] Log filtering by level
- [ ] Log search functionality
- [ ] Project template scaffolding
- [ ] HTTPS certificate creation
- [ ] Mutagen sync toggle
- [ ] PHP extension toggle
- [ ] License key validation
- [ ] Auto-updater check
- [ ] Window state persistence
- [ ] Drag & drop project add
- [ ] Toast notification display
- [ ] Confirm dialog actions
- [ ] Resource chart rendering
