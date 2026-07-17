import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import * as api from "@/lib/api";
import type { ResourcePoint } from "@/lib/types";

export default function ResourceChart() {
  const [data, setData] = useState<ResourcePoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    async function fetch() {
      try {
        const points = await api.getResourceHistory(30);
        setData(points);
      } catch {
        // Keep empty
      } finally {
        setLoading(false);
      }
    }

    fetch();
    interval = setInterval(fetch, 15000);

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="card p-6 text-center text-[13px] text-text-secondary">
        Loading resource metrics...
      </div>
    );
  }

  if (data.length === 0) {
    return null;
  }

  return (
    <div className="card p-4">
      <div className="section-title mb-4">
        Resource Usage (last 30 min)
      </div>

      <div className="flex flex-wrap gap-6">
        {/* CPU Chart */}
        <div className="min-w-[200px] flex-1">
          <div className="mb-1 text-[11px] text-text-secondary">CPU</div>
          <ResponsiveContainer width="100%" height={120}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="timestamp" tick={{ fontSize: 10, fill: "var(--color-text-secondary)" }} interval="preserveStartEnd" />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "var(--color-text-secondary)" }} width={30} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--color-card)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "6px",
                  fontSize: "12px",
                }}
              />
              <Line type="monotone" dataKey="cpu_percent" stroke="var(--color-primary)" strokeWidth={2} dot={false} name="CPU %" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* RAM Chart */}
        <div className="min-w-[200px] flex-1">
          <div className="mb-1 text-[11px] text-text-secondary">RAM (GB)</div>
          <ResponsiveContainer width="100%" height={120}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="timestamp" tick={{ fontSize: 10, fill: "var(--color-text-secondary)" }} interval="preserveStartEnd" />
              <YAxis domain={[0, "auto"]} tick={{ fontSize: 10, fill: "var(--color-text-secondary)" }} width={30} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--color-card)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "6px",
                  fontSize: "12px",
                }}
              />
              <Line type="monotone" dataKey="ram_gb" stroke="var(--color-success)" strokeWidth={2} dot={false} name="RAM (GB)" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Disk Chart */}
        <div className="min-w-[200px] flex-1">
          <div className="mb-1 text-[11px] text-text-secondary">Disk (GB)</div>
          <ResponsiveContainer width="100%" height={120}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="timestamp" tick={{ fontSize: 10, fill: "var(--color-text-secondary)" }} interval="preserveStartEnd" />
              <YAxis domain={[0, "auto"]} tick={{ fontSize: 10, fill: "var(--color-text-secondary)" }} width={30} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--color-card)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "6px",
                  fontSize: "12px",
                }}
              />
              <Line type="monotone" dataKey="disk_gb" stroke="var(--color-warning)" strokeWidth={2} dot={false} name="Disk (GB)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
