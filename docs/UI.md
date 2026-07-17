# Devstack — UI/UX Specification

## Design Principles

1. **Native Feel** — Looks like a macOS system app, not a web page
2. **Information Density** — Show relevant data without clutter
3. **Keyboard-First** — Power users can navigate without mouse
4. **Instant Feedback** — Every action has immediate visual response
5. **Consistent Spacing** — 4px base unit, multiples of 4 for all spacing

## Color Palette

### Light Mode (`data-theme="light"`)

| Token | Value | Usage |
|---|---|---|
| `--color-bg` | `#fafafa` | Main background |
| `--color-sidebar` | `#f4f4f5` | Sidebar background |
| `--color-card` | `#ffffff` | Card surfaces |
| `--color-border` | `#e4e4e7` | Borders, dividers |
| `--color-hover` | `#f4f4f5` | Hover states |
| `--color-text` | `#18181b` | Primary text |
| `--color-text-secondary` | `#71717a` | Secondary text |
| `--color-primary` | `#6366f1` | Primary actions (indigo) |
| `--color-primary-hover` | `#4f46e5` | Primary hover |
| `--color-success` | `#22c55e` | Running, success |
| `--color-warning` | `#f59e0b` | Warnings |
| `--color-error` | `#ef4444` | Errors, stopped |
| `--color-query` | `#8b5cf6` | Query logs (purple) |

### Dark Mode (`data-theme="dark"`)

| Token | Value | Usage |
|---|---|---|
| `--color-bg` | `#09090b` | Main background |
| `--color-sidebar` | `#131316` | Sidebar background |
| `--color-card` | `#18181b` | Card surfaces |
| `--color-border` | `#27272a` | Borders |
| `--color-hover` | `#27272a` | Hover states |
| `--color-text` | `#fafafa` | Primary text |
| `--color-text-secondary` | `#a1a1aa` | Secondary text |
| `--color-primary` | `#818cf8` | Primary actions |
| `--color-primary-hover` | `#6366f1` | Primary hover |
| `--color-success` | `#4ade80` | Running, success |
| `--color-warning` | `#fbbf24` | Warnings |
| `--color-error` | `#f87171` | Errors |
| `--color-query` | `#a78bfa` | Query logs |

### Terminal Colors (Fixed, theme-independent)

| Token | Value | Usage |
|---|---|---|
| `--color-terminal-bg` | `#1a1b26` | Terminal background |
| `--color-terminal-header` | `#16161e` | Terminal header |
| `--color-terminal-border` | `#2f3344` | Terminal borders |
| `--color-terminal-text` | `#a9b1d6` | Terminal text |
| `--color-terminal-muted` | `#565f89` | Terminal muted |
| `--color-terminal-bright` | `#c0caf5` | Terminal bright |
| `--color-terminal-prompt` | `#73daca` | Terminal prompt |

## Typography

| Class | Size | Weight | Usage |
|---|---|---|---|
| `.page-title` | 1.25rem (20px) | 700 | Page headings |
| `.page-subtitle` | 0.8125rem (13px) | 400 | Page descriptions |
| `.section-title` | 0.875rem (14px) | 600 | Section headings |
| `.label` | 0.75rem (12px) | 500 | Form labels |
| `.panel-header` | 0.6875rem (11px) | 600 | Panel headers, uppercase |

Font stack: `-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif`

## Spacing Scale

| Token | Value | Usage |
|---|---|---|
| `gap-1` | 0.25rem (4px) | Tight spacing |
| `gap-2` | 0.5rem (8px) | Default spacing |
| `gap-3` | 0.75rem (12px) | Comfortable spacing |
| `gap-4` | 1rem (16px) | Section spacing |
| `gap-6` | 1.5rem (24px) | Large spacing |
| `p-2` | 0.5rem (8px) | Small padding |
| `p-3` | 0.75rem (12px) | Default padding |
| `p-4` | 1rem (16px) | Card padding |
| `p-6` | 1.5rem (24px) | Page padding |

## Border Radius

| Token | Value | Usage |
|---|---|---|
| `rounded` | 0.375rem (6px) | Small elements |
| `rounded-lg` | 0.5rem (8px) | Buttons, inputs |
| `rounded-xl` | 0.75rem (12px) | Cards |
| `rounded-2xl` | 1rem (16px) | Modals |
| `rounded-full` | 9999px | Badges, toggles |

## Shadows

| Token | Value | Usage |
|---|---|---|
| `--shadow-card` | `0 1px 2px rgba(0,0,0,0.04), 0 1px 3px rgba(0,0,0,0.05)` | Cards (light) |
| `--shadow-elevated` | `0 20px 48px -12px rgba(0,0,0,0.18)` | Modals, dropdowns |

## Component Classes

### Cards

```css
.card {
  background-color: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  box-shadow: var(--shadow-card);
}

.card-interactive:hover {
  border-color: color-mix(in oklab, var(--color-primary) 35%, var(--color-border));
  box-shadow: 0 4px 16px -4px color-mix(in oklab, var(--color-primary) 18%, transparent);
}
```

### Buttons

| Class | Style | Usage |
|---|---|---|
| `.btn` | Base button | Default actions |
| `.btn-primary` | Gradient indigo | Primary actions (Add, Deploy, Save) |
| `.btn-danger` | Red border | Destructive actions (Stop, Remove) |
| `.btn-success` | Green border | Positive actions (Start, Enable) |
| `.btn-ghost` | Transparent | Secondary actions |

All buttons: `border-radius: 0.5rem`, `font-size: 0.75rem`, `padding: 0.375rem 0.75rem`, `transition: 0.15s`

### Badges

| Class | Color | Usage |
|---|---|---|
| `.badge-success` | Green | Running, active, enabled |
| `.badge-warning` | Amber | Warning, pending |
| `.badge-error` | Red | Stopped, error, failed |
| `.badge-primary` | Indigo | Info, selected |
| `.badge-muted` | Gray | Neutral, disabled |

All badges: `font-size: 0.6875rem`, `border-radius: 9999px`, `padding: 0.125rem 0.5rem`

### Form Controls

```css
.input, .select {
  border-radius: 0.5rem;
  border: 1px solid var(--color-border);
  background-color: var(--color-card);
  font-size: 0.8125rem;
  padding: 0.375rem 0.625rem;
}

.input:focus, .select:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-primary) 20%, transparent);
}
```

### Navigation

```css
.nav-item {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  color: var(--color-text-secondary);
  font-size: 0.8125rem;
  font-weight: 500;
}

.nav-item-active {
  background-color: color-mix(in oklab, var(--color-primary) 12%, transparent);
  color: var(--color-primary);
  font-weight: 600;
}
```

### Toggle Switch

```css
.toggle {
  width: 2.25rem;
  height: 1.25rem;
}

.toggle-track {
  background-color: var(--color-border);
  border-radius: 9999px;
}

.toggle input:checked + .toggle-track {
  background-color: var(--color-primary);
}

.toggle-thumb {
  width: 1rem;
  height: 1rem;
  background-color: #ffffff;
  border-radius: 50%;
  transform: translateX(1rem) when checked;
}
```

### Modal

```css
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  background-color: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(4px);
  animation: fade-in 0.15s ease-out;
}

.modal {
  background-color: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: 1rem;
  box-shadow: var(--shadow-elevated);
  animation: modal-in 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}
```

## Animations

| Name | Duration | Easing | Usage |
|---|---|---|---|
| `fade-in` | 0.15s | ease-out | Modal overlay |
| `modal-in` | 0.18s | cubic-bezier(0.16, 1, 0.3, 1) | Modal content |
| `toast-in` | 0.2s | ease-out | Toast notifications |

## Layout Structure

```
┌────────────────────────────────────────┐
│ Sidebar │        Main Content         │
│ (240px) │                             │
│         │  ┌────────────────────────┐ │
│  Logo   │  │ Page Header            │ │
│  Nav    │  │ (title + subtitle)     │ │
│  Items  │  └────────────────────────┘ │
│         │                             │
│  VM     │  ┌────────────────────────┐ │
│  Status │  │ Page Content           │ │
│  Svcs   │  │ (cards, tables, forms) │ │
│         │  └────────────────────────┘ │
│         │                             │
│         │  ┌────────────────────────┐ │
│         │  │ Terminal Panel         │ │
│         │  │ (toggle via Ctrl+J)    │ │
│         │  └────────────────────────┘ │
└────────────────────────────────────────┘
```

## Page Layouts

### Dashboard

- Service cards in grid (2-3 columns)
- Quick actions row (phpMyAdmin, Mailpit buttons)
- Resource chart (CPU/RAM/Disk over time)
- Recent logs preview

### Projects

- Project cards with name, domain, status badge
- Action buttons: Start, Stop, Restart, Open
- Add Project button (top right)
- Empty state with illustration

### Databases

- Server list (left panel): MySQL, MariaDB, MongoDB
- Database list (right panel): name, size, tables
- Query runner (bottom): SQL input, results table

### Deploy

- VPS config form: host, port, user, SSH key, remote dir
- Project list with deploy buttons
- Deployment history table

### Settings

- Collapsible sections (▼ System, ▼ Appearance, etc.)
- Form controls: inputs, selects, toggles
- Save/reset buttons per section

### Logs

- Filter bar: level dropdown, search input
- Log entries: timestamp, level badge, project, service, message
- Auto-scroll toggle, pause/resume button

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Cmd/Ctrl + 1` | Dashboard |
| `Cmd/Ctrl + 2` | Projects |
| `Cmd/Ctrl + 3` | Databases |
| `Cmd/Ctrl + 4` | Deploy |
| `Cmd/Ctrl + 5` | Settings |
| `Cmd/Ctrl + 6` | Logs |
| `Cmd/Ctrl + ,` | Settings |
| `Cmd/Ctrl + J` | Toggle terminal |
| `Esc` | Close modal / Return to dashboard |

## Responsive Behavior

- Minimum window: 900×600
- Default window: 1200×800
- Sidebar: fixed 240px
- Main content: fluid, scrollable
- Terminal panel: 40% height when open

## Accessibility

- Focus rings on all interactive elements
- ARIA labels on icon buttons
- Keyboard navigation support
- Color contrast: WCAG AA compliant
- Reduced motion support (disable animations)
