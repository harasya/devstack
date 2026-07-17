import { create } from "zustand";

type Theme = "system" | "light" | "dark";

interface ThemeStore {
  theme: Theme;
  resolved: "light" | "dark";
  setTheme: (theme: Theme) => void;
}

function getSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(resolved: "light" | "dark") {
  document.documentElement.setAttribute("data-theme", resolved);
  document.documentElement.style.colorScheme = resolved;
}

export const useThemeStore = create<ThemeStore>((set, get) => {
  const stored = (typeof localStorage !== "undefined"
    ? (localStorage.getItem("devstack-theme") as Theme | null)
    : null) ?? "system";

  const initialResolved = stored === "system" ? getSystemTheme() : stored;
  applyTheme(initialResolved);

  // Listen for system theme changes
  if (typeof window !== "undefined") {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if (get().theme === "system") {
        const resolved = getSystemTheme();
        set({ resolved });
        applyTheme(resolved);
      }
    });
  }

  return {
    theme: stored,
    resolved: initialResolved,
    setTheme: (theme: Theme) => {
      localStorage.setItem("devstack-theme", theme);
      const resolved = theme === "system" ? getSystemTheme() : theme;
      set({ theme, resolved });
      applyTheme(resolved);
    },
  };
});
