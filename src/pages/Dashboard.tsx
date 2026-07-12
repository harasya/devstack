import { useStore } from "@/lib/store";
import ServiceCard from "@/components/Dashboard/ServiceCard";

export default function Dashboard() {
  const services = useStore((s) => s.services);
  const projects = useStore((s) => s.projects);
  const logs = useStore((s) => s.logs);
  const vmRunning = useStore((s) => s.vmRunning);
  const vmRamUsed = useStore((s) => s.vmRamUsed);
  const vmRamTotal = useStore((s) => s.vmRamTotal);
  const servicesLoading = useStore((s) => s.servicesLoading);

  const runningCount = services.filter((s) => s.status === "running").length;

  if (servicesLoading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "60vh", color: "var(--color-text-secondary)", fontSize: "14px" }}>
        Loading services...
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "24px" }}>
        <div>
          <h1 style={{ fontSize: "20px", fontWeight: 700, margin: 0 }}>Dashboard</h1>
          <p style={{ fontSize: "13px", color: "var(--color-text-secondary)", margin: "4px 0 0" }}>
            {vmRunning ? "●" : "○"} VM {vmRunning ? "Running" : "Stopped"} | {projects.length} projects | {runningCount}/{services.length} services | RAM {vmRamUsed}/{vmRamTotal}GB
          </p>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
          gap: "12px",
          marginBottom: "24px",
        }}
      >
        {services.length === 0 ? (
          <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "48px", color: "var(--color-text-secondary)", fontSize: "14px" }}>
            No services found. Click "Install" in Settings to get started.
          </div>
        ) : (
          services.map((s) => (
            <ServiceCard key={s.name} {...s} />
          ))
        )}
      </div>

      <div
        style={{
          border: "1px solid var(--color-border)",
          borderRadius: "10px",
          padding: "16px",
          backgroundColor: "var(--color-card)",
          marginBottom: "16px",
        }}
      >
        <div style={{ fontWeight: 600, fontSize: "14px", marginBottom: "12px" }}>● Quick Actions</div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            onClick={() => window.open("http://localhost:8082", "_blank")}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              cursor: "pointer",
              fontSize: "13px",
              color: "var(--color-text)",
            }}
          >
            Open phpMyAdmin
          </button>
          <button
            onClick={() => window.open("http://localhost:8025", "_blank")}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              cursor: "pointer",
              fontSize: "13px",
              color: "var(--color-text)",
            }}
          >
            Open Mailpit
          </button>
        </div>
      </div>

      <div
        style={{
          border: "1px solid var(--color-border)",
          borderRadius: "10px",
          padding: "16px",
          backgroundColor: "var(--color-card)",
        }}
      >
        <div style={{ fontWeight: 600, fontSize: "14px", marginBottom: "8px" }}>▼ Recent Logs</div>
        {logs.length === 0 ? (
          <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", padding: "12px 0", textAlign: "center" }}>
            No logs yet.
          </div>
        ) : (
          logs.slice(-5).map((log, i) => (
            <div
              key={i}
              style={{
                fontSize: "12px",
                color: "var(--color-text-secondary)",
                padding: "2px 0",
                fontFamily: "monospace",
                display: "flex",
                gap: "6px",
              }}
            >
              <span style={{ color: "#9ca3af", width: "50px", flexShrink: 0 }}>{log.timestamp}</span>
              <span style={{ width: "18px", flexShrink: 0 }}>
                {log.level === "error" ? "❌" : log.level === "warn" ? "⚠" : "✅"}
              </span>
              <span style={{ color: log.level === "error" ? "var(--color-error)" : log.level === "warn" ? "var(--color-warning)" : "var(--color-text-secondary)" }}>
                {log.message}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
