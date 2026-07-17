import { useEffect, useRef } from "react";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { useLogsStore } from "@/lib/stores/logsStore";
import type { LogEntry } from "@/lib/types";

export function useLogStream() {
  const addLog = useLogsStore((s) => s.addLog);
  const unlistenRef = useRef<UnlistenFn | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const unlisten = await listen<LogEntry>("app-log", (event) => {
          if (!cancelled) {
            addLog(event.payload);
          }
        });
        unlistenRef.current = unlisten;
      } catch {
        // Tauri not available (browser dev mode)
      }
    })();

    return () => {
      cancelled = true;
      if (unlistenRef.current) {
        unlistenRef.current();
      }
    };
  }, []);
}
