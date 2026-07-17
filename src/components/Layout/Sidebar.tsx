import type { Page } from "@/App";
import { useServicesStore } from "@/lib/stores/servicesStore";
import { useConfirmStore } from "@/lib/stores/confirmStore";
import { useThemeStore } from "@/lib/theme";
import Icon from "@/components/Common/Icon";
import type { IconName } from "@/components/Common/Icon";
import Logo from "@/components/Common/Logo";

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  onToggleTerminal: () => void;
}

const navItems: { page: Page; label: string; icon: IconName }[] = [
  { page: "dashboard", label: "Dashboard", icon: "circle" },
  { page: "projects", label: "Projects", icon: "square" },
  { page: "databases", label: "Databases", icon: "database" },
  { page: "deploy", label: "Deploy", icon: "rocket" },
  { page: "ai-profiles", label: "AI Profiles", icon: "bot" },
  { page: "secret-vault", label: "Secret Vault", icon: "lockKeyhole" },
  { page: "settings", label: "Settings", icon: "settings" },
  { page: "logs", label: "Logs", icon: "list" },
];

export default function Sidebar({ currentPage, onNavigate, onToggleTerminal }: SidebarProps) {
  const services = useServicesStore((s) => s.services);
  const vmRunning = useServicesStore((s) => s.vmRunning);
  const vmRamUsed = useServicesStore((s) => s.vmRamUsed);
  const vmRamTotal = useServicesStore((s) => s.vmRamTotal);
  const startAll = useServicesStore((s) => s.startAll);
  const stopAll = useServicesStore((s) => s.stopAll);
  const restartAll = useServicesStore((s) => s.restartAll);
  const showConfirm = useConfirmStore((s) => s.showConfirm);

  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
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
    <aside className="flex w-[220px] flex-col border-r border-border bg-sidebar px-3 py-4 select-none">
      <div className="mb-6 flex items-center gap-2 px-2">
        <Logo />
        <span className="text-base font-bold tracking-tight">Devstack</span>
      </div>

      <nav className="flex-1 space-y-0.5">
        {navItems.map((item) => (
          <button
            key={item.page}
            onClick={() => onNavigate(item.page)}
            className={`nav-item ${currentPage === item.page ? "nav-item-active" : ""}`}
          >
            <Icon name={item.icon} className="shrink-0" />
            <span>{item.label}</span>
          </button>
        ))}
        <button onClick={onToggleTerminal} className="nav-item mt-1">
          <Icon name="terminal" className="shrink-0" />
          <span>Terminal</span>
        </button>
      </nav>

      <div className="mt-auto border-t border-border pt-3">
        <div className="flex flex-col gap-1.5">
          <button onClick={startAll} className="btn btn-success w-full gap-1.5 font-semibold">
            <Icon name="play" size={14} /> Start All
          </button>
          <button onClick={handleStopAll} className="btn w-full gap-1.5">
            <Icon name="square" size={14} /> Stop All
          </button>
          <button onClick={handleRestartAll} className="btn w-full gap-1.5">
            <Icon name="refreshCw" size={14} /> Restart
          </button>
        </div>

        <div className="segmented mt-3">
          {(["light", "dark", "system"] as const).map((t) => (
            <button
              key={t}
              data-active={theme === t}
              onClick={() => setTheme(t)}
              title={t.charAt(0).toUpperCase() + t.slice(1)}
            >
              {t === "light" ? <Icon name="sun" size={14} /> : t === "dark" ? <Icon name="moon" size={14} /> : <Icon name="settings" size={14} />}
            </button>
          ))}
        </div>

        <div className="mt-3 rounded-lg border border-border bg-card px-3 py-2.5 text-xs text-text-secondary shadow-card">
          <div className="flex items-center gap-1.5">
            <Icon name="circle" size={8} className={`${vmRunning ? "fill-success text-success" : "fill-error text-error"}`} />
            <span className="font-medium text-text">VM {vmRunning ? "Running" : "Stopped"}</span>
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span>Services:</span>
            <span className="font-medium text-text">{runningCount}/{services.length}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>RAM</span>
            <span className="font-medium text-text">{vmRamUsed} / {vmRamTotal}GB</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
