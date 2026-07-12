import { useState, useEffect } from "react";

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
    <div
      style={{
        border: "1px solid var(--color-border)",
        borderRadius: "10px",
        padding: "20px",
        backgroundColor: "var(--color-card)",
        maxWidth: "500px",
      }}
    >
      <div style={{ fontSize: "14px", fontWeight: 600, marginBottom: "8px" }}>
        Pulling images ({totalDone + totalPulling}/{pulls.length})
      </div>

      {/* Overall progress */}
      <div style={{ marginBottom: "16px" }}>
        <div
          style={{
            height: "6px",
            backgroundColor: "var(--color-border)",
            borderRadius: "3px",
            overflow: "hidden",
            marginBottom: "4px",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${overallPct}%`,
              backgroundColor: "var(--color-primary)",
              borderRadius: "3px",
              transition: "width 0.3s ease",
            }}
          />
        </div>
        <div style={{ fontSize: "11px", color: "var(--color-text-secondary)", textAlign: "right" }}>
          {formatSize(currentMb)} / {formatSize(totalMb)} ({overallPct}%)
        </div>
      </div>

      {/* Individual image progress */}
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {pulls.map((pull, i) => {
          const pct = pull.total > 0 ? Math.round((pull.current / pull.total) * 100) : 0;
          const isDone = pull.status === "done";

          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "12px", flexShrink: 0, color: isDone ? "var(--color-success)" : "var(--color-text)" }}>
                {isDone ? "✅" : pull.status === "error" ? "❌" : "⟳"}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: "12px", marginBottom: "2px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {pull.image}
                </div>
                <div
                  style={{
                    height: "4px",
                    backgroundColor: "var(--color-border)",
                    borderRadius: "2px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: isDone ? "100%" : `${pct}%`,
                      backgroundColor: isDone ? "var(--color-success)" : "var(--color-primary)",
                      borderRadius: "2px",
                      transition: "width 0.3s ease",
                    }}
                  />
                </div>
              </div>
              <span style={{ fontSize: "11px", color: "var(--color-text-secondary)", flexShrink: 0, width: "80px", textAlign: "right" }}>
                {isDone ? "✅ Done" : `${formatSize(pull.current)}/${formatSize(pull.total)}`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
