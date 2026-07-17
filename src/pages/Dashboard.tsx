import { useServicesStore } from "@/lib/stores/servicesStore";
import { useProjectsStore } from "@/lib/stores/projectsStore";
import { useLogsStore } from "@/lib/stores/logsStore";
import ServiceCard from "@/components/Dashboard/ServiceCard";
import Icon from "@/components/Common/Icon";
import ResourceChart from "@/components/Dashboard/ResourceChart";
import { openUrl } from "@/lib/open-url";

export default function Dashboard() {
  const services = useServicesStore((s) => s.services);
  const projects = useProjectsStore((s) => s.projects);
  const logs = useLogsStore((s) => s.logs);
  const vmRunning = useServicesStore((s) => s.vmRunning);
  const vmRamUsed = useServicesStore((s) => s.vmRamUsed);
  const vmRamTotal = useServicesStore((s) => s.vmRamTotal);
  const servicesLoading = useServicesStore((s) => s.servicesLoading);
  const initialFetchDone = useServicesStore((s) => s.initialFetchDone);

  const runningCount = services.filter((s) => s.status === "running").length;

  if (!initialFetchDone && servicesLoading) {
    return (
      <div className="loading-state">Loading services...</div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle flex items-center gap-1.5">
            <span className={vmRunning ? "text-success" : "text-text-secondary"}>
              <Icon name="circle" size={8} className={vmRunning ? "fill-current" : ""} />
            </span>
            VM {vmRunning ? "Running" : "Stopped"} · {projects.length} projects · {runningCount}/{services.length} services · RAM {vmRamUsed}/{vmRamTotal}GB
          </p>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
        {services.length === 0 ? (
          <div className="empty-state col-span-full">
            No services found. Click "Install" in Settings to get started.
          </div>
        ) : (
          services.map((s) => (
            <ServiceCard key={s.name} {...s} />
          ))
        )}
      </div>

      <div className="mb-4">
        <ResourceChart />
      </div>

      <div className="card mb-4 p-4">
        <div className="section-title mb-3 flex items-center gap-1"><Icon name="circle" size={8} className="fill-current" /> Quick Actions</div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => openUrl("http://localhost:8082")}
            className="btn"
          >
            Open phpMyAdmin
          </button>
          <button
            onClick={() => openUrl("http://localhost:8025")}
            className="btn"
          >
            Open Mailpit
          </button>
        </div>
      </div>

      <div className="card p-4">
        <div className="section-title mb-2">▼ Recent Logs</div>
        {logs.length === 0 ? (
          <div className="py-3 text-center text-xs text-text-secondary">
            No logs yet.
          </div>
        ) : (
          logs.slice(-5).map((log, i) => (
            <div
              key={i}
              className="flex gap-1.5 py-0.5 font-mono text-xs text-text-secondary"
            >
              <span className="w-[50px] shrink-0 text-text-secondary/70">{log.timestamp}</span>
              <span className="w-[18px] shrink-0">
                <Icon name={log.level === "error" ? "xCircle" : log.level === "warn" ? "alertTriangle" : "checkCircle"} size={14} className={log.level === "error" ? "text-error" : log.level === "warn" ? "text-warning" : "text-success"} />
              </span>
              <span className={
                log.level === "error"
                  ? "text-error"
                  : log.level === "warn"
                    ? "text-warning"
                    : "text-text-secondary"
              }>
                {log.message}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
