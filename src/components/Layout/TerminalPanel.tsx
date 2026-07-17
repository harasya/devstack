import { useState, useRef, useEffect, useCallback } from "react";
import { useProjectsStore } from "@/lib/stores/projectsStore";
import { Command } from "@tauri-apps/plugin-shell";

interface Tab {
  id: string;
  name: string;
  lines: string[];
  command: string;
  process: { write: (data: string) => Promise<void> } | null;
}

let tabCounter = 0;

export default function TerminalPanel({ onClose }: TerminalPanelProps) {
  const projects = useProjectsStore((s) => s.projects);
  const [tabs, setTabs] = useState<Tab[]>(() => [
    {
      id: "tab-" + (++tabCounter),
      name: "Terminal",
      lines: [
        "Devstack Terminal",
        "Type a command and press Enter to run it in the project directory.",
        "",
      ],
      command: "",
      process: null,
    },
  ]);
  const [activeTab, setActiveTab] = useState(tabs[0].id);
  const [input, setInput] = useState("");
  const [showNewTabMenu, setShowNewTabMenu] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [tabs, activeTab]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [activeTab]);

  const active = tabs.find((t) => t.id === activeTab) || tabs[0];

  const addLine = useCallback((tabId: string, line: string) => {
    setTabs((prev) =>
      prev.map((t) =>
        t.id === tabId ? { ...t, lines: [...t.lines.slice(-500), line] } : t,
      ),
    );
  }, []);

  const addTab = useCallback(
    (name: string, _initialCommand?: string) => {
      const id = "tab-" + (++tabCounter);
      const newTab: Tab = {
        id,
        name,
        lines: [`Starting ${name}...`, ""],
        command: "",
        process: null,
      };

      setTabs((prev) => [...prev, newTab]);
      setActiveTab(id);
      setShowNewTabMenu(false);
    },
    [addLine],
  );

  const closeTab = useCallback(
    (tabId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setTabs((prev) => {
        const filtered = prev.filter((t) => t.id !== tabId);
        if (activeTab === tabId && filtered.length > 0) {
          setActiveTab(filtered[filtered.length - 1].id);
        }
        return filtered;
      });
    },
    [activeTab],
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!input.trim()) return;

      addLine(active.id, `$ ${input}`);

      // Run via Tauri shell plugin
      try {
        const cmd = Command.create("bash", ["-c", input.trim()]);
        const output = await cmd.execute();
        if (output.stdout) {
          output.stdout.split("\n").forEach((l: string) => addLine(active.id, l));
        }
        if (output.stderr) {
          output.stderr.split("\n").forEach((l: string) => addLine(active.id, l));
        }
      } catch (e) {
        addLine(active.id, `Error: ${e}`);
      }

      setInput("");
    },
    [input, active.id, addLine],
  );

  return (
    <div className="flex h-[240px] flex-col border-t border-border bg-terminal-bg shadow-[0_-4px_16px_-8px_rgba(0,0,0,0.4)]">
      {/* Tab bar */}
      <div className="flex min-h-8 items-center justify-between border-b border-terminal-border bg-terminal-header px-3">
        <div className="flex items-center gap-0.5 overflow-hidden">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex max-w-40 cursor-pointer items-center gap-1.5 rounded-t px-2.5 py-1 text-xs whitespace-nowrap transition-colors ${
                tab.id === activeTab
                  ? "bg-terminal-border text-terminal-text"
                  : "text-terminal-muted hover:bg-terminal-border/50 hover:text-terminal-text"
              }`}
            >
              <span className="overflow-hidden text-ellipsis">{tab.name}</span>
              {tabs.length > 1 && (
                <button
                  onClick={(e) => closeTab(tab.id, e)}
                  className="cursor-pointer border-none bg-transparent p-0 text-xs leading-none text-terminal-muted transition-colors hover:text-terminal-text"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          <div className="relative">
            <button
              onClick={() => setShowNewTabMenu(!showNewTabMenu)}
              className="cursor-pointer border-none bg-transparent px-2 py-1 text-base leading-none text-terminal-muted transition-colors hover:text-terminal-text"
              title="New tab"
            >
              +
            </button>
            {showNewTabMenu && (
              <div className="absolute bottom-full left-0 z-[100] min-w-[150px] rounded-md border border-terminal-border bg-terminal-bg p-1 shadow-elevated">
                <div
                  onClick={() => addTab("Terminal")}
                  className="cursor-pointer rounded px-2.5 py-1.5 text-xs text-terminal-text transition-colors hover:bg-terminal-border"
                >
                  New Terminal
                </div>
                {projects.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => addTab(p.name, `cd ${p.path} && ls`)}
                    className="cursor-pointer rounded px-2.5 py-1.5 text-xs text-terminal-text transition-colors hover:bg-terminal-border"
                  >
                    {p.name}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <button
          onClick={onClose}
          className="cursor-pointer border-none bg-transparent text-sm text-terminal-muted transition-colors hover:text-terminal-text"
        >
          ✕
        </button>
      </div>

      {/* Output */}
      <div
        ref={outputRef}
        className="flex-1 overflow-auto px-3 py-2 font-mono text-[13px] leading-normal text-terminal-text"
      >
        {active.lines.map((line, i) => (
          <div key={i} className="break-all whitespace-pre-wrap">
            {line}
          </div>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center border-t border-terminal-border bg-terminal-header px-3 py-1"
      >
        <span className="mr-2 font-mono text-[13px] text-terminal-prompt">$</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 border-none bg-transparent font-mono text-[13px] text-terminal-bright outline-none placeholder:text-terminal-muted"
          placeholder="Type a command..."
        />
      </form>
    </div>
  );
}

interface TerminalPanelProps {
  onClose: () => void;
}
