import { useStore } from "@/lib/store";

interface ServiceCardProps {
  name: string;
  port: number;
  status: "running" | "stopped" | "error";
  cpu?: string;
  memory?: string;
}

export default function ServiceCard({ name, port, status, cpu, memory }: ServiceCardProps) {
  const startService = useStore((s) => s.startService);
  const stopService = useStore((s) => s.stopService);
  const restartService = useStore((s) => s.restartService);
  const showConfirm = useStore((s) => s.showConfirm);

  const statusColor =
    status === "running"
      ? "var(--color-success)"
      : status === "error"
      ? "var(--color-error)"
      : "var(--color-text-secondary)";

  const handleStop = () => {
    showConfirm(
      `Stop ${name}?`,
      `Active connections to ${name} will be dropped.`,
      () => stopService(name)
    );
  };

  const handleRestart = () => {
    showConfirm(
      `Restart ${name}?`,
      `${name} will restart. Downtime ~2-3 seconds.`,
      () => restartService(name)
    );
  };

  return (
    <div
      style={{
        border: status === "error" ? "1px solid var(--color-error)" : "1px solid var(--color-border)",
        borderRadius: "10px",
        padding: "16px",
        backgroundColor: "var(--color-card)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
        <span style={{ fontWeight: 600, fontSize: "14px" }}>{name}</span>
        <span
          style={{
            color: statusColor,
            fontSize: "12px",
            fontWeight: 500,
          }}
        >
          {status === "running" ? "● ON" : status === "error" ? "● ERR" : "○ OFF"}
        </span>
      </div>
      <div style={{ fontSize: "24px", fontWeight: 700, color: "var(--color-text-secondary)", marginBottom: "8px" }}>
        {port}
      </div>
      {(cpu || memory) && (
        <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginBottom: "8px" }}>
          {cpu && <div>CPU {cpu}</div>}
          {memory && <div>RAM {memory}</div>}
        </div>
      )}
      <div style={{ display: "flex", gap: "4px" }}>
        {status === "stopped" && (
          <button
            onClick={() => startService(name)}
            style={{
              flex: 1,
              padding: "4px 8px",
              borderRadius: "6px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              cursor: "pointer",
              fontSize: "12px",
            }}
          >
            ▶ Start
          </button>
        )}
        {status === "running" && (
          <>
            <button
              onClick={handleStop}
              style={{
                flex: 1,
                padding: "4px 8px",
                borderRadius: "6px",
                border: "1px solid var(--color-border)",
                background: "transparent",
                cursor: "pointer",
                fontSize: "12px",
              }}
            >
              ■ Stop
            </button>
            <button
              onClick={handleRestart}
              style={{
                flex: 1,
                padding: "4px 8px",
                borderRadius: "6px",
                border: "1px solid var(--color-border)",
                background: "transparent",
                cursor: "pointer",
                fontSize: "12px",
              }}
            >
              ⟳ Restart
            </button>
          </>
        )}
      </div>
    </div>
  );
}
