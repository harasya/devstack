import { useEffect, useRef } from "react";
import type { Page } from "@/App";

interface WindowState {
  width: number;
  height: number;
  x: number | null;
  y: number | null;
  lastPage: Page;
}

const STORAGE_KEY = "devstack-window-state";

function loadState(): WindowState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveState(state: WindowState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export function useWindowState(
  currentPage: Page,
  setCurrentPage: (page: Page) => void,
) {
  const savedRef = useRef(false);

  useEffect(() => {
    if (savedRef.current) return;
    savedRef.current = true;

    const saved = loadState();
    if (saved) {
      // Restore last page
      if (saved.lastPage) {
        setCurrentPage(saved.lastPage);
      }

      // Restore window size/position
      (async () => {
        try {
          const { getCurrentWindow } = await import("@tauri-apps/api/window");
          const win = getCurrentWindow();
          if (saved.width && saved.height) {
            await win.setSize(
              new (await import("@tauri-apps/api/dpi")).LogicalSize(
                saved.width,
                saved.height,
              ),
            );
          }
          if (saved.x !== null && saved.y !== null) {
            await win.setPosition(
              new (await import("@tauri-apps/api/dpi")).LogicalPosition(
                saved.x,
                saved.y,
              ),
            );
          }
        } catch {
          // Not running in Tauri — ignore
        }
      })();
    }
  }, []);

  // Save page changes
  const prevPage = useRef(currentPage);
  useEffect(() => {
    if (prevPage.current !== currentPage) {
      prevPage.current = currentPage;
      const existing = loadState() || {} as WindowState;
      saveState({ ...existing, lastPage: currentPage });
    }
  }, [currentPage]);

  // Listen for resize/move
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | null = null;

    async function listen() {
      try {
        const { getCurrentWindow } = await import("@tauri-apps/api/window");
        const win = getCurrentWindow();

        const save = async () => {
          if (timeout) clearTimeout(timeout);
          timeout = setTimeout(async () => {
            try {
              const size = await win.outerSize();
              const pos = await win.outerPosition();
              const existing = loadState() || {} as WindowState;
              saveState({
                ...existing,
                width: size.width,
                height: size.height,
                x: pos.x,
                y: pos.y,
              });
            } catch {}
          }, 500);
        };

        const unload = await win.onResized(save);
        const unload2 = await win.onMoved(save);

        return () => {
          unload();
          unload2();
          if (timeout) clearTimeout(timeout);
        };
      } catch {
        // Not in Tauri
      }
    }

    const cleanupPromise = listen();
    return () => {
      cleanupPromise.then((cleanup) => cleanup?.());
    };
  }, []);
}
