import { useServicesStore } from "@/lib/stores/servicesStore";
import { useConfirmStore } from "@/lib/stores/confirmStore";
import Icon from "@/components/Common/Icon";

interface ServiceCardProps {
  name: string;
  port: number;
  status: "running" | "stopped" | "error";
  cpu?: string;
  memory?: string;
}

export default function ServiceCard({ name, port, status, cpu, memory }: ServiceCardProps) {
  const startService = useServicesStore((s) => s.startService);
  const stopService = useServicesStore((s) => s.stopService);
  const restartService = useServicesStore((s) => s.restartService);
  const showConfirm = useConfirmStore((s) => s.showConfirm);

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
      className={`card card-interactive p-4 ${
        status === "error" ? "border-error/50" : ""
      }`}
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold">{name}</span>
        <span
          className={`badge ${
            status === "running"
              ? "badge-success"
              : status === "error"
                ? "badge-error"
                : "badge-muted"
          }`}
        >
          {status === "running" ? <><Icon name="circle" size={8} className="fill-current" /> ON</> : status === "error" ? <><Icon name="circle" size={8} className="fill-current" /> ERR</> : <><Icon name="circle" size={8} /> OFF</>}
        </span>
      </div>
      <div className="mb-2 text-2xl font-bold tracking-tight text-text-secondary">
        {port}
      </div>
      {(cpu || memory) && (
        <div className="mb-2 text-xs text-text-secondary">
          {cpu && <div>CPU {cpu}</div>}
          {memory && <div>RAM {memory}</div>}
        </div>
      )}
      <div className="flex gap-1">
        {status === "stopped" && (
          <button
            onClick={() => startService(name)}
            className="btn btn-success flex-1"
          >
            <Icon name="play" size={14} /> Start
          </button>
        )}
        {status === "running" && (
          <>
            <button onClick={handleStop} className="btn flex-1">
              <Icon name="square" size={14} /> Stop
            </button>
            <button onClick={handleRestart} className="btn flex-1">
              <Icon name="refreshCw" size={14} /> Restart
            </button>
          </>
        )}
      </div>
    </div>
  );
}
