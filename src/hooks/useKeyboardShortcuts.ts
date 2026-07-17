import { useEffect } from "react";
import type { Page } from "@/App";

export function useKeyboardShortcuts(
  currentPage: Page,
  onNavigate: (page: Page) => void,
  toggleTerminal: () => void,
) {
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      const mod = e.metaKey || e.ctrlKey;

      if (e.key === "Escape") {
        e.preventDefault();
        onNavigate("dashboard");
        return;
      }

      if (mod && !e.shiftKey) {
        switch (e.key) {
          case "1":
            e.preventDefault();
            onNavigate("dashboard");
            break;
          case "2":
            e.preventDefault();
            onNavigate("projects");
            break;
          case "3":
            e.preventDefault();
            onNavigate("databases");
            break;
          case "4":
            e.preventDefault();
            onNavigate("deploy");
            break;
          case "5":
            e.preventDefault();
            onNavigate("settings");
            break;
          case "6":
            e.preventDefault();
            onNavigate("logs");
            break;
          case ",":
            e.preventDefault();
            onNavigate("settings");
            break;
          case "j":
            e.preventDefault();
            toggleTerminal();
            break;
        }
      }
    }

    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [currentPage, onNavigate, toggleTerminal]);
}
