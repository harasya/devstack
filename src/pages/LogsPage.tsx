import { useState } from "react";
import { useStore } from "@/lib/store";

const levelIcon: Record<string, string> = {
  info: "✅",
  warn: "⚠",
  error: "❌",
  request: "📥",
  query: "🗄",
};

const levelColor: Record<string, string> = {
  info: "var(--color-success)",
  warn: "var(--color-warning)",
  error: "var(--color-error)",
  request: "var(--color-primary)",
  query: "#8b5cf6",
};

export default function LogsPage() {
  const logs = useStore((s) => s.logs);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const filtered = logs.filter((entry) => {
    if (filter === "errors" && entry.level !== "error" && entry.level !== "warn") return false;
    if (filter.startsWith("project:") && entry.project !== filter.replace("project:", "")) return false;
    if (search && !entry.message.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const projects = [...new Set(logs.map((l) => l.project))];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
        <h1 style={{ fontSize: "20px", fontWeight: 700, margin: 0 }}>
          Logs
          <span style={{ fontSize: "14px", fontWeight: 400, color: "var(--color-text-secondary)", marginLeft: "8px" }}>
            ({filtered.length})
          </span>
        </h1>
        <div style={{ display: "flex", gap: "8px" }}>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            style={{
              padding: "6px 10px",
              borderRadius: "6px",
              border: "1px solid var(--color-border)",
              background: "var(--color-card)",
              color: "var(--color-text)",
              fontSize: "12px",
            }}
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
            style={{
              padding: "6px 10px",
              borderRadius: "6px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              color: "var(--color-text)",
              fontSize: "12px",
              width: "150px",
            }}
          />
        </div>
      </div>

      <div
        style={{
          flex: 1,
          border: "1px solid var(--color-border)",
          borderRadius: "10px",
          backgroundColor: "var(--color-card)",
          overflow: "auto",
          fontFamily: "monospace",
          fontSize: "12px",
        }}
      >
        {filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "48px", color: "var(--color-text-secondary)" }}>
            {search ? "No matching logs found." : "No logs yet. Start services to see logs here."}
          </div>
        ) : (
          filtered.map((entry, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "6px 12px",
                borderBottom: "1px solid var(--color-border)",
                color: "var(--color-text-secondary)",
              }}
            >
              <span style={{ color: "#9ca3af", width: "60px", flexShrink: 0 }}>[{entry.timestamp}]</span>
              <span style={{ width: "20px", flexShrink: 0 }}>{levelIcon[entry.level] || "•"}</span>
              <span
                style={{
                  width: "80px",
                  flexShrink: 0,
                  color: levelColor[entry.level],
                  fontWeight: 500,
                }}
              >
                [{entry.project}]
              </span>
              <span>{entry.message}</span>
            </div>
          ))
        )}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          padding: "8px 12px",
          fontSize: "12px",
          color: "var(--color-text-secondary)",
        }}
      >
        <span style={{ color: "var(--color-success)" }}>{logs.length > 0 ? "● Live" : "○ Idle"}</span>
      </div>
    </div>
  );
}
