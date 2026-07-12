interface ProjectCardProps {
  name: string;
  path: string;
  domain: string;
  status: "running" | "stopped";
  stack: string;
  onRemove: () => void;
}

export default function ProjectCard({ name, path, domain, status, stack, onRemove }: ProjectCardProps) {
  const statusColor = status === "running" ? "var(--color-success)" : "var(--color-text-secondary)";

  return (
    <div
      style={{
        border: "1px solid var(--color-border)",
        borderRadius: "10px",
        padding: "16px",
        backgroundColor: "var(--color-card)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontWeight: 600, fontSize: "15px" }}>{name}</span>
          <span
            style={{
              color: statusColor,
              fontSize: "12px",
              fontWeight: 500,
              backgroundColor: status === "running" ? "rgba(34,197,94,0.1)" : "transparent",
              padding: "2px 8px",
              borderRadius: "12px",
            }}
          >
            ● {status === "running" ? "Running" : "Stopped"}
          </span>
        </div>
        <div style={{ display: "flex", gap: "4px" }}>
          <button
            style={{
              padding: "4px 10px",
              borderRadius: "6px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              cursor: "pointer",
              fontSize: "12px",
            }}
            title={status === "running" ? "Stop" : "Start"}
          >
            {status === "running" ? "■" : "▶"}
          </button>
          <button
            style={{
              padding: "4px 10px",
              borderRadius: "6px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              cursor: "pointer",
              fontSize: "12px",
            }}
            title="Restart"
          >
            ⟳
          </button>
        </div>
      </div>
      <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginBottom: "4px" }}>
        📁 {path}
      </div>
      <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginBottom: "8px" }}>
        {stack}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: "13px", color: "var(--color-primary)" }}>🌐 {domain}</span>
        <div style={{ display: "flex", gap: "6px" }}>
          <button
            onClick={() => window.open(`http://${domain}`, "_blank")}
            style={{
              padding: "4px 12px",
              borderRadius: "6px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              cursor: "pointer",
              fontSize: "12px",
              color: "var(--color-text)",
            }}
          >
            Open
          </button>
          <button
            onClick={onRemove}
            style={{
              padding: "4px 12px",
              borderRadius: "6px",
              border: "1px solid var(--color-error)",
              background: "transparent",
              cursor: "pointer",
              fontSize: "12px",
              color: "var(--color-error)",
            }}
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}
