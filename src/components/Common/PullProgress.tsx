import Icon from "@/components/Common/Icon";

interface ImagePull {
  image: string;
  current: number;
  total: number;
  status: "pulling" | "extracting" | "done" | "error";
}

interface PullProgressProps {
  pulls?: ImagePull[];
  onComplete?: () => void;
}

const mockPulls: ImagePull[] = [
  { image: "php:8.3-apache", current: 334, total: 334, status: "done" },
  { image: "mysql:8.4", current: 512, total: 512, status: "done" },
  { image: "nginx:latest", current: 156, total: 245, status: "pulling" },
  { image: "redis:7-alpine", current: 12, total: 32, status: "pulling" },
  { image: "mongo:7", current: 0, total: 700, status: "pulling" },
];

function formatSize(mb: number): string {
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)}GB`;
  return `${Math.round(mb)}MB`;
}

export default function PullProgress({ pulls = mockPulls }: PullProgressProps) {
  const totalDone = pulls.filter((p) => p.status === "done").length;
  const totalPulling = pulls.filter((p) => p.status === "pulling").length;
  const totalMb = pulls.reduce((sum, p) => sum + p.total, 0);
  const currentMb = pulls.reduce((sum, p) => sum + p.current, 0);
  const overallPct = totalMb > 0 ? Math.round((currentMb / totalMb) * 100) : 0;

  return (
    <div className="card max-w-[500px] p-5">
      <div className="mb-2 text-sm font-semibold">
        Pulling images ({totalDone + totalPulling}/{pulls.length})
      </div>

      {/* Overall progress */}
      <div className="mb-4">
        <div className="mb-1 h-1.5 overflow-hidden rounded-full bg-border">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${overallPct}%` }}
          />
        </div>
        <div className="text-right text-[11px] text-text-secondary">
          {formatSize(currentMb)} / {formatSize(totalMb)} ({overallPct}%)
        </div>
      </div>

      {/* Individual image progress */}
      <div className="flex flex-col gap-2.5">
        {pulls.map((pull, i) => {
          const pct = pull.total > 0 ? Math.round((pull.current / pull.total) * 100) : 0;
          const isDone = pull.status === "done";

          return (
            <div key={i} className="flex items-center gap-2.5">
              <span className={`shrink-0 ${isDone ? "text-success" : pull.status === "error" ? "text-error" : "text-text"}`}>
                {isDone ? <Icon name="checkCircle" size={14} /> : pull.status === "error" ? <Icon name="xCircle" size={14} /> : <Icon name="refreshCw" size={14} className="animate-spin" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="mb-0.5 overflow-hidden text-xs text-ellipsis whitespace-nowrap">
                  {pull.image}
                </div>
                <div className="h-1 overflow-hidden rounded-full bg-border">
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${
                      isDone ? "bg-success" : "bg-primary"
                    }`}
                    style={{ width: isDone ? "100%" : `${pct}%` }}
                  />
                </div>
              </div>
              <span className="w-20 shrink-0 text-right text-[11px] text-text-secondary">
                {isDone ? <><Icon name="checkCircle" size={12} className="text-success" /> Done</> : `${formatSize(pull.current)}/${formatSize(pull.total)}`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
