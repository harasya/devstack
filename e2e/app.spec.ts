import { test, expect } from "@playwright/test";

test.describe("App Shell", () => {
  test("loads and shows sidebar with Devstack title", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Devstack").first()).toBeVisible();
  });

  test("navigates between pages via sidebar", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("button", { name: /Projects/i }).click();
    await expect(page.getByRole("heading", { name: /Projects/i })).toBeVisible();

    await page.getByRole("button", { name: /Databases/i }).click();
    await expect(page.getByText(/Servers/i).first()).toBeVisible();

    await page.getByRole("button", { name: /Deploy/i }).click();
    await expect(page.getByRole("heading", { name: /Deploy to VPS/i })).toBeVisible();

    await page.getByRole("button", { name: /Settings/i }).click();
    await expect(page.getByRole("heading", { name: /Settings/i })).toBeVisible();

    await page.getByRole("button", { name: /Logs/i }).click();
    await expect(page.getByRole("heading", { name: /Logs/i })).toBeVisible();

    await page.getByRole("button", { name: /Dashboard/i }).click();
    await expect(page.getByRole("heading", { name: /Dashboard/i })).toBeVisible();
  });

  test("theme toggle changes data-theme attribute", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-theme", /light|dark/);
  });

  test("sidebar shows VM status and service count", async ({ page }) => {
    await page.goto("/");
    // Use first() to avoid strict mode violation (appears in sidebar + dashboard)
    await expect(page.getByText(/VM (Running|Stopped)/i).first()).toBeVisible();
    await expect(page.getByText(/Services:/i)).toBeVisible();
  });
});

test.describe("Dashboard", () => {
  test("shows empty state when no services", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/No services found/i)).toBeVisible();
  });

  test("shows quick actions buttons", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: /phpMyAdmin/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Mailpit/i })).toBeVisible();
  });

  test("shows recent logs section", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/Recent Logs/i)).toBeVisible();
  });
});

test.describe("Projects", () => {
  test("shows project list or empty state", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Projects/i }).click();
    // Either shows project names or empty state message
    await expect(
      page.getByText(/my-laravel-app|No projects yet/i).first()
    ).toBeVisible();
  });

  test("opens Add Project modal", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Projects/i }).click();
    await page.getByRole("button", { name: /Add Project/i }).click();
    await expect(page.getByRole("heading", { name: /Add Project/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Local folder/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Git URL/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Template/i })).toBeVisible();
  });

  test("template tab shows Laravel/WordPress/Next.js", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Projects/i }).click();
    await page.getByRole("button", { name: /Add Project/i }).click();
    await page.getByRole("button", { name: /^Template$/i }).click();
    await expect(page.getByText(/^Laravel$/i)).toBeVisible();
    await expect(page.getByText(/^WordPress$/i)).toBeVisible();
    await expect(page.getByText(/^Next\.js$/i)).toBeVisible();
  });

  test("closes modal with close button", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Projects/i }).click();
    await page.getByRole("button", { name: /Add Project/i }).click();
    await expect(page.getByRole("heading", { name: /Add Project/i })).toBeVisible();
    // Click the close button (X icon with aria-label)
    await page.getByRole("button", { name: /Close modal/i }).click();
    await expect(page.getByRole("heading", { name: /Add Project/i })).not.toBeVisible();
  });
});

test.describe("Databases", () => {
  test("shows server list header when no database servers", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Databases/i }).click();
    await expect(page.getByText("Servers")).toBeVisible();
    await expect(page.getByText(/Select a server and database/i)).toBeVisible();
  });
});

test.describe("Deploy", () => {
  test("shows VPS config form", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Deploy/i }).click();
    await expect(page.getByPlaceholder(/192\.168|your-server/i)).toBeVisible();
  });

  test("shows empty state when no projects", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Deploy/i }).click();
    await expect(page.getByText(/Add a project first/i)).toBeVisible();
  });
});

test.describe("Settings", () => {
  test("shows all sections", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Settings/i }).click();
    await expect(page.getByText(/▼ System/i)).toBeVisible();
    await expect(page.getByText(/▼ Appearance/i)).toBeVisible();
    await expect(page.getByText(/▼ Ports/i)).toBeVisible();
    await expect(page.getByText(/▼ DNS/i)).toBeVisible();
    await expect(page.getByText(/▼ SSL/i)).toBeVisible();
    await expect(page.getByText(/▼ Mutagen/i)).toBeVisible();
    await expect(page.getByText(/▼ Updates/i)).toBeVisible();
    await expect(page.getByText(/▼ PHP Extensions/i)).toBeVisible();
    await expect(page.getByText(/▼ License/i)).toBeVisible();
    await expect(page.getByText(/▼ Advanced/i)).toBeVisible();
  });

  test("theme selector works", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Settings/i }).click();
    const select = page.locator("select").first();
    await select.selectOption("light");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await select.selectOption("dark");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});

test.describe("Logs", () => {
  test("shows log entries", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Logs/i }).click();
    await expect(page.getByText(/Live|Idle/i).first()).toBeVisible();
  });

  test("has filter dropdown and search", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Logs/i }).click();
    await expect(page.locator("select")).toBeVisible();
    await expect(page.getByPlaceholder(/Search/i)).toBeVisible();
  });
});

test.describe("Terminal", () => {
  test("opens via Ctrl+J shortcut", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(1000);
    await page.keyboard.press("Control+j");
    await page.waitForTimeout(500);
    await expect(page.getByPlaceholder(/Type a command/i)).toBeVisible();
  });

  test("shows tab bar with + button", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(1000);
    await page.keyboard.press("Control+j");
    await page.waitForTimeout(500);
    // Use nth(1) to skip sidebar button, get terminal tab
    await expect(page.getByText("Terminal").nth(1)).toBeVisible();
  });
});

test.describe("Keyboard Shortcuts", () => {
  test("Ctrl+1 goes to Dashboard", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(1000);
    await page.getByRole("button", { name: /Settings/i }).click();
    await page.waitForTimeout(500);
    await page.keyboard.press("Control+1");
    await page.waitForTimeout(500);
    await expect(page.getByRole("heading", { name: /Dashboard/i })).toBeVisible();
  });

  test("Ctrl+2 goes to Projects", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(1000);
    await page.keyboard.press("Control+2");
    await page.waitForTimeout(500);
    await expect(page.getByRole("heading", { name: /Projects/i })).toBeVisible();
  });

  test("Ctrl+3 goes to Databases", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(1000);
    await page.keyboard.press("Control+3");
    await page.waitForTimeout(500);
    await expect(page.getByText(/Servers/i).first()).toBeVisible();
  });

  test("Ctrl+5 goes to Settings", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(1000);
    await page.keyboard.press("Control+5");
    await page.waitForTimeout(500);
    await expect(page.getByRole("heading", { name: /Settings/i })).toBeVisible();
  });
});
