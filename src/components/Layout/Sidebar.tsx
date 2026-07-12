import type { Page } from "@/App";
import { useStore } from "@/lib/store";

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  onToggleTerminal: () => void;
}

const navItems: { page: Page; label: string; icon: string }[] = [
  { page: "dashboard", label: "Dashboard", icon: "●" },
  { page: "projects", label: "Projects", icon: "■" },
  { page: "settings", label: "Settings", icon: "⚙" },
  { page: "logs", label: "Logs", icon: "📋" },
];

export default function Sidebar({ currentPage, onNavigate, onToggleTerminal }: SidebarProps) {
  const services = useStore((s) => s.services);
  const vmRunning = useStore((s) => s.vmRunning);
  const vmRamUsed = useStore((s) => s.vmRamUsed);
  const vmRamTotal = useStore((s) => s.vmRamTotal);
  const startAll = useStore((s) => s.startAll);
  const stopAll = useStore((s) => s.stopAll);
  const restartAll = useStore((s) => s.restartAll);
  const showConfirm = useStore((s) => s.showConfirm);

  const runningCount = services.filter((s) => s.status === "running").length;

  const handleStopAll = () => {
    showConfirm(
      "Stop All Services",
      `This will stop ${runningCount} running services. Active connections will be dropped.`,
      stopAll
    );
  };

  const handleRestartAll = () => {
    showConfirm(
      "Restart All Services",
      `This will restart ${services.length} services. Downtime ~5-10 seconds.`,
      restartAll
    );
  };

  return (
    <aside
      style={{
        width: "220px",
        backgroundColor: "var(--color-sidebar)",
        borderRight: "1px solid var(--color-border)",
        display: "flex",
        flexDirection: "column",
        padding: "16px",
        userSelect: "none",
      }}
    >
      <div style={{ fontSize: "18px", fontWeight: 700, marginBottom: "24px", padding: "8px 12px" }}>
        Devstack
      </div>

      <nav style={{ flex: 1 }}>
        {navItems.map((item) => (
          <button
            key={item.page}
            onClick={() => onNavigate(item.page)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              width: "100%",
              padding: "10px 12px",
              borderRadius: "8px",
              border: "none",
              background: currentPage === item.page ? "var(--color-primary)" : "transparent",
              color: currentPage === item.page ? "#fff" : "var(--color-text)",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: currentPage === item.page ? 600 : 400,
              marginBottom: "4px",
              transition: "background 0.15s",
            }}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
        <button
          onClick={onToggleTerminal}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            width: "100%",
            padding: "10px 12px",
            borderRadius: "8px",
            border: "none",
            background: "transparent",
            color: "var(--color-text-secondary)",
            cursor: "pointer",
            fontSize: "14px",
            marginTop: "8px",
          }}
        >
          <span>⌨</span>
          <span>Terminal</span>
        </button>
      </nav>

      <div style={{ borderTop: "1px solid var(--color-border)", paddingTop: "16px", marginTop: "auto" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <button
            onClick={startAll}
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              color: "var(--color-success)",
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: 600,
            }}
          >
            ▶ Start All
          </button>
          <button
            onClick={handleStopAll}
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              color: "var(--color-text)",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            ■ Stop All
          </button>
          <button
            onClick={handleRestartAll}
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              color: "var(--color-text)",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            ⟳ Restart
          </button>
        </div>
        <div style={{ marginTop: "12px", padding: "8px 12px", fontSize: "12px", color: "var(--color-text-secondary)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ color: vmRunning ? "var(--color-success)" : "var(--color-error)", fontSize: "8px" }}>●</span>
            VM {vmRunning ? "Running" : "Stopped"}
          </div>
          <div>Services: {runningCount}/{services.length}</div>
          <div>RAM {vmRamUsed} / {vmRamTotal}GB</div>
        </div>
      </div>
    </aside>
  );
}
