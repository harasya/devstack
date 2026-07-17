# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: app.spec.ts >> Projects >> closes modal on backdrop click
- Location: e2e/app.spec.ts:93:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: /✕/i })

```

# Page snapshot

```yaml
- generic [ref=e4]:
  - complementary [ref=e5]:
    - generic [ref=e6]:
      - img "Devstack logo" [ref=e7]
      - generic [ref=e8]: Devstack
    - navigation [ref=e9]:
      - button "Dashboard" [ref=e10] [cursor=pointer]:
        - img [ref=e11]
        - generic [ref=e13]: Dashboard
      - button "Projects" [ref=e14] [cursor=pointer]:
        - img [ref=e15]
        - generic [ref=e17]: Projects
      - button "Databases" [ref=e18] [cursor=pointer]:
        - img [ref=e19]
        - generic [ref=e23]: Databases
      - button "Deploy" [ref=e24] [cursor=pointer]:
        - img [ref=e25]
        - generic [ref=e30]: Deploy
      - button "AI Profiles" [ref=e31] [cursor=pointer]:
        - img [ref=e32]
        - generic [ref=e35]: AI Profiles
      - button "Secret Vault" [ref=e36] [cursor=pointer]:
        - img [ref=e37]
        - generic [ref=e41]: Secret Vault
      - button "Settings" [ref=e42] [cursor=pointer]:
        - img [ref=e43]
        - generic [ref=e46]: Settings
      - button "Logs" [ref=e47] [cursor=pointer]:
        - img [ref=e48]
        - generic [ref=e49]: Logs
      - button "Terminal" [ref=e50] [cursor=pointer]:
        - img [ref=e51]
        - generic [ref=e53]: Terminal
    - generic [ref=e54]:
      - generic [ref=e55]:
        - button "Start All" [ref=e56] [cursor=pointer]:
          - img [ref=e57]
          - text: Start All
        - button "Stop All" [ref=e59] [cursor=pointer]:
          - img [ref=e60]
          - text: Stop All
        - button "Restart" [ref=e62] [cursor=pointer]:
          - img [ref=e63]
          - text: Restart
      - generic [ref=e68]:
        - button "Light" [ref=e69] [cursor=pointer]:
          - img [ref=e70]
        - button "Dark" [ref=e76] [cursor=pointer]:
          - img [ref=e77]
        - button "System" [ref=e79] [cursor=pointer]:
          - img [ref=e80]
      - generic [ref=e83]:
        - generic [ref=e84]:
          - img [ref=e85]
          - generic [ref=e87]: VM Stopped
        - generic [ref=e88]:
          - generic [ref=e89]: "Services:"
          - generic [ref=e90]: 0/0
        - generic [ref=e91]:
          - generic [ref=e92]: RAM
          - generic [ref=e93]: 0 / 0GB
  - main [ref=e94]:
    - generic [ref=e95]:
      - generic [ref=e96]:
        - heading "Projects(0)" [level=1] [ref=e97]:
          - text: Projects
          - generic [ref=e98]: (0)
        - button "+ Add Project" [active] [ref=e99] [cursor=pointer]
      - generic [ref=e100]:
        - img [ref=e101]
        - generic [ref=e103]: No projects yet
        - generic [ref=e104]: Add a project or drag a folder here to get started.
      - generic [ref=e106]:
        - generic [ref=e107]:
          - heading "Add Project" [level=2] [ref=e108]
          - button [ref=e109] [cursor=pointer]:
            - img [ref=e110]
        - generic [ref=e113]:
          - button "Local folder" [ref=e114] [cursor=pointer]
          - button "Git URL" [ref=e115] [cursor=pointer]
          - button "Template" [ref=e116] [cursor=pointer]
        - generic [ref=e117]:
          - generic [ref=e118]: Project name
          - textbox "my-project (auto-filled from folder name)" [ref=e119]
        - generic [ref=e120]:
          - generic [ref=e121]: Local folder
          - generic [ref=e122]:
            - textbox "~/Projects/my-app" [ref=e123]
            - button "Browse" [ref=e124] [cursor=pointer]
        - generic [ref=e125]:
          - button "Cancel" [ref=e126] [cursor=pointer]
          - button "Add Project" [ref=e127] [cursor=pointer]
```

# Test source

```ts
  1   | import { test, expect } from "@playwright/test";
  2   | 
  3   | test.describe("App Shell", () => {
  4   |   test("loads and shows sidebar with Devstack title", async ({ page }) => {
  5   |     await page.goto("/");
  6   |     await expect(page.getByText("Devstack").first()).toBeVisible();
  7   |   });
  8   | 
  9   |   test("navigates between pages via sidebar", async ({ page }) => {
  10  |     await page.goto("/");
  11  | 
  12  |     await page.getByRole("button", { name: /Projects/i }).click();
  13  |     await expect(page.getByRole("heading", { name: /Projects/i })).toBeVisible();
  14  | 
  15  |     await page.getByRole("button", { name: /Databases/i }).click();
  16  |     await expect(page.getByText(/Servers/i).first()).toBeVisible();
  17  | 
  18  |     await page.getByRole("button", { name: /Deploy/i }).click();
  19  |     await expect(page.getByRole("heading", { name: /Deploy to VPS/i })).toBeVisible();
  20  | 
  21  |     await page.getByRole("button", { name: /Settings/i }).click();
  22  |     await expect(page.getByRole("heading", { name: /Settings/i })).toBeVisible();
  23  | 
  24  |     await page.getByRole("button", { name: /Logs/i }).click();
  25  |     await expect(page.getByRole("heading", { name: /Logs/i })).toBeVisible();
  26  | 
  27  |     await page.getByRole("button", { name: /Dashboard/i }).click();
  28  |     await expect(page.getByRole("heading", { name: /Dashboard/i })).toBeVisible();
  29  |   });
  30  | 
  31  |   test("theme toggle changes data-theme attribute", async ({ page }) => {
  32  |     await page.goto("/");
  33  |     const html = page.locator("html");
  34  |     await expect(html).toHaveAttribute("data-theme", /light|dark/);
  35  |   });
  36  | 
  37  |   test("sidebar shows VM status and service count", async ({ page }) => {
  38  |     await page.goto("/");
  39  |     // Use first() to avoid strict mode violation (appears in sidebar + dashboard)
  40  |     await expect(page.getByText(/VM (Running|Stopped)/i).first()).toBeVisible();
  41  |     await expect(page.getByText(/Services:/i)).toBeVisible();
  42  |   });
  43  | });
  44  | 
  45  | test.describe("Dashboard", () => {
  46  |   test("shows empty state when no services", async ({ page }) => {
  47  |     await page.goto("/");
  48  |     await expect(page.getByText(/No services found/i)).toBeVisible();
  49  |   });
  50  | 
  51  |   test("shows quick actions buttons", async ({ page }) => {
  52  |     await page.goto("/");
  53  |     await expect(page.getByRole("button", { name: /phpMyAdmin/i })).toBeVisible();
  54  |     await expect(page.getByRole("button", { name: /Mailpit/i })).toBeVisible();
  55  |   });
  56  | 
  57  |   test("shows recent logs section", async ({ page }) => {
  58  |     await page.goto("/");
  59  |     await expect(page.getByText(/Recent Logs/i)).toBeVisible();
  60  |   });
  61  | });
  62  | 
  63  | test.describe("Projects", () => {
  64  |   test("shows project list or empty state", async ({ page }) => {
  65  |     await page.goto("/");
  66  |     await page.getByRole("button", { name: /Projects/i }).click();
  67  |     // Either shows project names or empty state message
  68  |     await expect(
  69  |       page.getByText(/my-laravel-app|No projects yet/i).first()
  70  |     ).toBeVisible();
  71  |   });
  72  | 
  73  |   test("opens Add Project modal", async ({ page }) => {
  74  |     await page.goto("/");
  75  |     await page.getByRole("button", { name: /Projects/i }).click();
  76  |     await page.getByRole("button", { name: /Add Project/i }).click();
  77  |     await expect(page.getByRole("heading", { name: /Add Project/i })).toBeVisible();
  78  |     await expect(page.getByRole("button", { name: /Local folder/i })).toBeVisible();
  79  |     await expect(page.getByRole("button", { name: /Git URL/i })).toBeVisible();
  80  |     await expect(page.getByRole("button", { name: /Template/i })).toBeVisible();
  81  |   });
  82  | 
  83  |   test("template tab shows Laravel/WordPress/Next.js", async ({ page }) => {
  84  |     await page.goto("/");
  85  |     await page.getByRole("button", { name: /Projects/i }).click();
  86  |     await page.getByRole("button", { name: /Add Project/i }).click();
  87  |     await page.getByRole("button", { name: /^Template$/i }).click();
  88  |     await expect(page.getByText(/^Laravel$/i)).toBeVisible();
  89  |     await expect(page.getByText(/^WordPress$/i)).toBeVisible();
  90  |     await expect(page.getByText(/^Next\.js$/i)).toBeVisible();
  91  |   });
  92  | 
  93  |   test("closes modal on backdrop click", async ({ page }) => {
  94  |     await page.goto("/");
  95  |     await page.getByRole("button", { name: /Projects/i }).click();
  96  |     await page.getByRole("button", { name: /Add Project/i }).click();
  97  |     await expect(page.getByRole("heading", { name: /Add Project/i })).toBeVisible();
  98  |     // Click the ✕ close button
> 99  |     await page.getByRole("button", { name: /✕/i }).click();
      |                                                    ^ Error: locator.click: Test timeout of 30000ms exceeded.
  100 |     await expect(page.getByRole("heading", { name: /Add Project/i })).not.toBeVisible();
  101 |   });
  102 | });
  103 | 
  104 | test.describe("Databases", () => {
  105 |   test("shows server list header when no database servers", async ({ page }) => {
  106 |     await page.goto("/");
  107 |     await page.getByRole("button", { name: /Databases/i }).click();
  108 |     await expect(page.getByText("Servers")).toBeVisible();
  109 |     await expect(page.getByText(/Select a server and database/i)).toBeVisible();
  110 |   });
  111 | });
  112 | 
  113 | test.describe("Deploy", () => {
  114 |   test("shows VPS config form", async ({ page }) => {
  115 |     await page.goto("/");
  116 |     await page.getByRole("button", { name: /Deploy/i }).click();
  117 |     await expect(page.getByPlaceholder(/192\.168|your-server/i)).toBeVisible();
  118 |   });
  119 | 
  120 |   test("shows empty state when no projects", async ({ page }) => {
  121 |     await page.goto("/");
  122 |     await page.getByRole("button", { name: /Deploy/i }).click();
  123 |     await expect(page.getByText(/Add a project first/i)).toBeVisible();
  124 |   });
  125 | });
  126 | 
  127 | test.describe("Settings", () => {
  128 |   test("shows all sections", async ({ page }) => {
  129 |     await page.goto("/");
  130 |     await page.getByRole("button", { name: /Settings/i }).click();
  131 |     await expect(page.getByText(/▼ System/i)).toBeVisible();
  132 |     await expect(page.getByText(/▼ Appearance/i)).toBeVisible();
  133 |     await expect(page.getByText(/▼ Ports/i)).toBeVisible();
  134 |     await expect(page.getByText(/▼ DNS/i)).toBeVisible();
  135 |     await expect(page.getByText(/▼ SSL/i)).toBeVisible();
  136 |     await expect(page.getByText(/▼ Mutagen/i)).toBeVisible();
  137 |     await expect(page.getByText(/▼ Updates/i)).toBeVisible();
  138 |     await expect(page.getByText(/▼ PHP Extensions/i)).toBeVisible();
  139 |     await expect(page.getByText(/▼ License/i)).toBeVisible();
  140 |     await expect(page.getByText(/▼ Advanced/i)).toBeVisible();
  141 |   });
  142 | 
  143 |   test("theme selector works", async ({ page }) => {
  144 |     await page.goto("/");
  145 |     await page.getByRole("button", { name: /Settings/i }).click();
  146 |     const select = page.locator("select").first();
  147 |     await select.selectOption("light");
  148 |     await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  149 |     await select.selectOption("dark");
  150 |     await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  151 |   });
  152 | });
  153 | 
  154 | test.describe("Logs", () => {
  155 |   test("shows log entries", async ({ page }) => {
  156 |     await page.goto("/");
  157 |     await page.getByRole("button", { name: /Logs/i }).click();
  158 |     await expect(page.getByText(/Live|Idle/i).first()).toBeVisible();
  159 |   });
  160 | 
  161 |   test("has filter dropdown and search", async ({ page }) => {
  162 |     await page.goto("/");
  163 |     await page.getByRole("button", { name: /Logs/i }).click();
  164 |     await expect(page.locator("select")).toBeVisible();
  165 |     await expect(page.getByPlaceholder(/Search/i)).toBeVisible();
  166 |   });
  167 | });
  168 | 
  169 | test.describe("Terminal", () => {
  170 |   test("opens via Ctrl+J shortcut", async ({ page }) => {
  171 |     await page.goto("/");
  172 |     await page.waitForTimeout(1000);
  173 |     await page.keyboard.press("Control+j");
  174 |     await page.waitForTimeout(500);
  175 |     await expect(page.getByPlaceholder(/Type a command/i)).toBeVisible();
  176 |   });
  177 | 
  178 |   test("shows tab bar with + button", async ({ page }) => {
  179 |     await page.goto("/");
  180 |     await page.waitForTimeout(1000);
  181 |     await page.keyboard.press("Control+j");
  182 |     await page.waitForTimeout(500);
  183 |     // Use nth(1) to skip sidebar button, get terminal tab
  184 |     await expect(page.getByText("Terminal").nth(1)).toBeVisible();
  185 |   });
  186 | });
  187 | 
  188 | test.describe("Keyboard Shortcuts", () => {
  189 |   test("Ctrl+1 goes to Dashboard", async ({ page }) => {
  190 |     await page.goto("/");
  191 |     await page.waitForTimeout(1000);
  192 |     await page.getByRole("button", { name: /Settings/i }).click();
  193 |     await page.waitForTimeout(500);
  194 |     await page.keyboard.press("Control+1");
  195 |     await page.waitForTimeout(500);
  196 |     await expect(page.getByRole("heading", { name: /Dashboard/i })).toBeVisible();
  197 |   });
  198 | 
  199 |   test("Ctrl+2 goes to Projects", async ({ page }) => {
```