import { useState, useRef, useEffect, useCallback } from "react";
import { useLogsStore } from "@/lib/stores/logsStore";
import Icon from "@/components/Common/Icon";

const levelIcon: Record<string, string> = {
  info: "checkCircle",
  warn: "alertTriangle",
  error: "xCircle",
  request: "inbox",
  query: "database",
};

const levelClass: Record<string, string> = {
  info: "text-success",
  warn: "text-warning",
  error: "text-error",
  request: "text-primary",
  query: "text-query",
};

export default function LogsPage() {
  const logs = useLogsStore((s) => s.logs);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [paused, setPaused] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const logEndRef = useRef<HTMLDivElement>(null);
  const prevLengthRef = useRef(logs.length);

  const filtered = logs.filter((entry) => {
    if (filter === "errors" && entry.level !== "error" && entry.level !== "warn") return false;
    if (filter.startsWith("project:") && entry.project !== filter.replace("project:", "")) return false;
    if (search && !entry.message.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const projects = [...new Set(logs.map((l) => l.project))];

  // Track new logs for pause indicator
  useEffect(() => {
    if (paused && logs.length > prevLengthRef.current) {
      setNewCount((c) => c + (logs.length - prevLengthRef.current));
    }
    prevLengthRef.current = logs.length;
  }, [logs.length, paused]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (!paused && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [filtered.length, paused]);

  const handlePause = useCallback(() => {
    if (paused) {
      setPaused(false);
      setNewCount(0);
    } else {
      setPaused(true);
    }
  }, [paused]);

  return (
    <div className="flex h-full flex-col">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="page-title">
          Logs
          <span className="ml-2 text-sm font-normal text-text-secondary">
            ({filtered.length})
          </span>
        </h1>
        <div className="flex gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="select text-xs"
          >
            <option value="all">All Services</option>
            <option value="errors">Errors only</option>
            {projects.map((p) => (
              <option key={p} value={`project:${p}`}>Project: {p}</option>
            ))}
          </select>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="input w-[150px] text-xs"
          />
          <button
            onClick={handlePause}
            className={`btn ${paused ? "border-warning/45 bg-warning/10 font-semibold text-warning" : ""}`}
          >
            {paused ? <><Icon name="play" size={14} /> Resume ({newCount} new)</> : <><Icon name="pause" size={14} /> Pause</>}
          </button>
        </div>
      </div>

      <div className="card flex-1 overflow-auto font-mono text-xs">
        {filtered.length === 0 ? (
          <div className="empty-state">
            {search ? "No matching logs found." : "No logs yet. Start services to see logs here."}
          </div>
        ) : (
          filtered.map((entry, i) => (
            <div
              key={`${entry.timestamp}-${i}`}
              className="group flex items-center gap-2 border-b border-border px-3 py-1.5 text-text-secondary transition-colors hover:bg-hover/50"
            >
              <span className="w-[60px] shrink-0 text-text-secondary/70">[{entry.timestamp}]</span>
              <span className="w-5 shrink-0"><Icon name={(levelIcon[entry.level] || "circle") as any} size={12} /></span>
              <span className={`w-20 shrink-0 font-medium ${levelClass[entry.level]}`}>
                [{entry.project}]
              </span>
              <span className="flex-1">{entry.message}</span>
              <button
                onClick={() => navigator.clipboard.writeText(entry.message)}
                className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-text-secondary/50 hover:text-text"
                title="Copy message"
              >
                <Icon name="clipboardList" size={12} />
              </button>
            </div>
          ))
        )}
        <div ref={logEndRef} />
      </div>

      <div className="flex items-center justify-between px-3 py-2 text-xs text-text-secondary">
        <div className="flex items-center gap-3">
          <span className={logs.length > 0 ? "text-success" : "text-text-secondary"}>
            {logs.length > 0 ? <><Icon name="circle" size={8} className="inline-block align-middle fill-current" /> <span className="align-middle">Live</span></> : <><Icon name="circle" size={8} className="inline-block align-middle" /> <span className="align-middle">Idle</span></>}
          </span>
          <span>{logs.length} entries</span>
          {paused && <span className="text-warning">(paused — {newCount} new)</span>}
        </div>
        <button
          onClick={() => useLogsStore.getState().clearLogs()}
          className="btn text-[11px] text-text-secondary"
        >
          Clear
        </button>
      </div>
    </div>
  );
}
