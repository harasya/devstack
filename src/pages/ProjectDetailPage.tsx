import { useState, useRef, useEffect, useCallback } from "react";
import { useProjectsStore } from "@/lib/stores/projectsStore";
import { useLogsStore } from "@/lib/stores/logsStore";
import { useConfirmStore } from "@/lib/stores/confirmStore";
import { useMutagenStore } from "@/lib/stores/mutagenStore";
import { useSystemStore } from "@/lib/stores/systemStore";
import * as api from "@/lib/api";
import type { DetectedEditor } from "@/lib/api";
import { openUrl } from "@/lib/open-url";
import Icon from "@/components/Common/Icon";

function getDevPort(webServer?: string): number {
  switch (webServer) {
    case "Nuxt": return 3000;
    case "Next.js": return 3000;
    case "Vite": return 5173;
    case "SvelteKit": return 5173;
    case "Remix": return 3000;
    case "Angular": return 4200;
    case "Node.js": return 3000;
    case "Nginx": return 8081;
    case "Apache": return 8080;
    default: return 8080;
  }
}

function getProjectUrl(domain: string, webServer: string | undefined, proxyPort: number): string {
  if (proxyPort === 80) return `http://${domain}`;
  if (proxyPort > 0) return `http://${domain}:${proxyPort}`;
  return `http://localhost:${getDevPort(webServer)}`;
}

const levelIcon: Record<string, string> = {
  info: "checkCircle",
  warn: "alertTriangle",
  error: "xCircle",
  request: "inbox",
  query: "database",
};

const levelClass: Record<string, string> = {
  info: "text-success",
  warn: "text-warning",
  error: "text-error",
  request: "text-primary",
  query: "text-query",
};

interface ProjectDetailPageProps {
  projectId: string;
  onBack: () => void;
}

export default function ProjectDetailPage({ projectId, onBack }: ProjectDetailPageProps) {
  const projects = useProjectsStore((s) => s.projects);
  const logs = useLogsStore((s) => s.logs);
  const showConfirm = useConfirmStore((s) => s.showConfirm);
  const mutagenSyncEnabled = useMutagenStore((s) => s.mutagenSyncEnabled[projectId]);
  const setMutagenSync = useMutagenStore((s) => s.setMutagenSync);
  const projectStatus = useProjectsStore((s) => s.projectStatuses[projectId]);
  const proxyPort = useSystemStore((s) => s.proxyPort);
  const startProject = useProjectsStore((s) => s.startProject);
  const stopProject = useProjectsStore((s) => s.stopProject);
  const restartProject = useProjectsStore((s) => s.restartProject);
  const updateProject = useProjectsStore((s) => s.updateProject);

  const project = projects.find((p) => p.id === projectId);

  const [httpsEnabled, setHttpsEnabled] = useState(false);
  const [logFilter, setLogFilter] = useState("all");
  const [logSearch, setLogSearch] = useState("");
  const [paused, setPaused] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const logEndRef = useRef<HTMLDivElement>(null);
  const [editors, setEditors] = useState<DetectedEditor[]>([]);
  const [showEditorMenu, setShowEditorMenu] = useState(false);
  const [showOpenMenu, setShowOpenMenu] = useState(false);
  const [directPort, setDirectPort] = useState<number | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const openRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.detectEditors().then(setEditors).catch(() => {});
    api.getProjectPort(projectId).then(setDirectPort).catch(() => {});
  }, [projectId]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (editorRef.current && !editorRef.current.contains(e.target as Node)) {
        setShowEditorMenu(false);
      }
      if (openRef.current && !openRef.current.contains(e.target as Node)) {
        setShowOpenMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);
  const prevLengthRef = useRef(logs.length);

  // Filter logs for this project only
  const projectLogs = logs.filter((l) => l.project === projectId || l.project === project?.name);

  const filtered = projectLogs.filter((entry) => {
    if (logFilter === "errors" && entry.level !== "error" && entry.level !== "warn") return false;
    if (logSearch && !entry.message.toLowerCase().includes(logSearch.toLowerCase())) return false;
    return true;
  });

  useEffect(() => {
    if (paused && projectLogs.length > prevLengthRef.current) {
      setNewCount((c) => c + (projectLogs.length - prevLengthRef.current));
    }
    prevLengthRef.current = projectLogs.length;
  }, [projectLogs.length, paused]);

  useEffect(() => {
    if (!paused && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [filtered.length, paused]);

  const handlePause = useCallback(() => {
    if (paused) { setPaused(false); setNewCount(0); }
    else { setPaused(true); }
  }, [paused]);

  const toggleHttps = async () => {
    try {
      if (httpsEnabled) { await api.disableHttps(projectId); }
      else { await api.enableHttps(projectId); }
      setHttpsEnabled(!httpsEnabled);
    } catch (e) {
      alert(`Could not ${httpsEnabled ? "disable" : "enable"} HTTPS: ${e}`);
    }
  };

  const toggleMutagen = async () => {
    if (!project) return;
    try {
      if (mutagenSyncEnabled) {
        await api.disableMutagenSync(projectId);
        setMutagenSync(projectId, false);
      } else {
        await api.enableMutagenSync(projectId, project.path);
        setMutagenSync(projectId, true);
      }
    } catch (e) {
      alert(`Mutagen sync failed: ${e}`);
    }
  };

  if (!project) {
    return (
      <div className="empty-state">
        <div className="text-lg font-medium mb-2">Project not found</div>
        <button onClick={onBack} className="btn btn-primary mt-2">Back to Projects</button>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col">
      {/* Header */}
      <div className="mb-4 flex items-center gap-3">
        <button onClick={onBack} className="btn px-2.5 text-[13px]">
          ← Projects
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="page-title">{project.name}</h1>
            <span className={`badge ${project.status === "running" ? "badge-success" : "badge-muted"} inline-flex items-center gap-1`}>
              <Icon name="circle" size={8} className={project.status === "running" ? "fill-current" : ""} /> {project.status === "running" ? "Running" : "Stopped"}
            </span>
          </div>
          <p className="page-subtitle">
            {project.domain} · {project.stack}
          </p>
        </div>
        <div className="flex gap-1.5">
          {(() => {
            const ps = projectStatus || project.status;
            const isStarting = ps === "starting";
            const isStopping = ps === "stopping";
            const isRunning = ps === "running";
            const isBusy = isStarting || isStopping;

            if (isBusy) {
              return (
                <button disabled className="btn opacity-50 inline-flex items-center gap-1">
                  <Icon name="loader" size={14} className="animate-spin" /> {isStarting ? "Starting..." : "Stopping..."}
                </button>
              );
            }
            if (!isRunning) {
              return (
                <button onClick={() => startProject(projectId)} className="btn btn-success">
                  <Icon name="play" size={14} /> Start
                </button>
              );
            }
            return (
              <button
                onClick={() => showConfirm("Stop Project", `Stop ${project.name}?`, () => stopProject(projectId))}
                className="btn"
              >
                <Icon name="square" size={14} /> Stop
              </button>
            );
          })()}
          <button
            onClick={() => showConfirm("Restart Project", `Restart ${project.name}?`, () => restartProject(projectId))}
            className="btn"
          >
            <Icon name="refreshCw" size={14} /> Restart
          </button>
          <div className="relative" ref={openRef}>
            <button
              onClick={() => setShowOpenMenu(!showOpenMenu)}
              disabled={projectStatus !== "running" && project.status !== "running"}
              className="btn"
              title="Open project"
            >
              Open <Icon name="chevronDown" size={12} />
            </button>
            {showOpenMenu && (
              <div className="absolute right-0 top-full z-50 mt-1 min-w-[220px] rounded-lg border border-border bg-card py-1 shadow-elevated">
                <button
                  onClick={() => {
                    setShowOpenMenu(false);
                    openUrl(getProjectUrl(project.domain, project.web_server, proxyPort));
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-text hover:bg-hover"
                >
                  <Icon name="globe" size={12} />
                  <span className="flex-1 text-left">Proxy</span>
                  <span className="text-[10px] text-text-secondary">{getProjectUrl(project.domain, project.web_server, proxyPort).replace(/^https?:\/\//, "")}</span>
                </button>
                {directPort !== null && (
                  <button
                    onClick={() => {
                      setShowOpenMenu(false);
                      openUrl(`http://localhost:${directPort}`);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-text hover:bg-hover"
                  >
                    <Icon name="externalLink" size={12} />
                    <span className="flex-1 text-left">Direct</span>
                    <span className="text-[10px] text-text-secondary">localhost:{directPort}</span>
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="relative" ref={editorRef}>
            <button
              onClick={() => setShowEditorMenu(!showEditorMenu)}
              className="btn"
              title="Open in editor"
            >
              <Icon name="code" size={14} />
            </button>
            {showEditorMenu && editors.length > 0 && (
              <div className="absolute right-0 top-full z-50 mt-1 min-w-[160px] rounded-lg border border-border bg-card py-1 shadow-elevated">
                {editors.map((ed) => (
                  <button
                    key={ed.id}
                    onClick={async () => {
                      setShowEditorMenu(false);
                      try {
                        await api.openInEditor(ed.id, project.path);
                      } catch {}
                    }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-text hover:bg-hover"
                  >
                    {ed.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Info cards */}
      <div className="mb-4 grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
        <div className="card p-3">
          <div className="label mb-1">Path</div>
          <div className="font-mono text-xs text-text-secondary break-all">{project.path}</div>
        </div>
        <div className="card p-3">
          <div className="label mb-1">Domain</div>
          <div className="text-xs font-medium text-primary">{project.domain}</div>
        </div>
        <div className="card p-3">
          <div className="label mb-1">Web Server</div>
          <div className="text-xs">{project.web_server || "—"}</div>
        </div>
        {project.php_version && (
          <div className="card p-3">
            <div className="label mb-1">PHP</div>
            <div className="text-xs">{project.php_version}</div>
          </div>
        )}
        <div className="card p-3">
          <div className="label mb-1">Databases</div>
          <div className="text-xs">{project.databases.length > 0 ? project.databases.join(", ") : "—"}</div>
        </div>
      </div>

      {/* Dev config */}
      {project.stack && (project.stack.includes("Node.js") || project.stack.includes("Nuxt") || project.stack.includes("Next.js") || project.stack.includes("Vite") || project.stack.includes("SvelteKit") || project.stack.includes("Remix") || project.stack.includes("Angular")) && (
        <div className="card mb-4 p-3">
          <div className="label mb-2">Dev Command</div>
          <div className="flex items-center gap-2">
            <div className="flex gap-0.5 rounded-md border border-border p-0.5">
              {["npm", "pnpm", "yarn"].map((pm) => (
                <button
                  key={pm}
                  onClick={() => updateProject(projectId, { packageManager: pm })}
                  className={`px-2 py-0.5 text-xs rounded transition ${
                    project.package_manager === pm
                      ? "bg-primary text-white font-semibold"
                      : "text-text-secondary hover:text-text"
                  }`}
                >
                  {pm}
                </button>
              ))}
            </div>
            {!project.custom_dev_script ? (
              <div className="flex items-center gap-1 text-xs font-mono text-text-secondary">
                <span>run</span>
                <input
                  type="text"
                  defaultValue={project.dev_script || "dev"}
                  className="input w-20 text-xs text-center font-mono"
                  onBlur={(e) => {
                    const val = e.target.value.trim() || "dev";
                    updateProject(projectId, { devScript: val });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                  }}
                />
              </div>
            ) : (
              <input
                type="text"
                defaultValue={project.custom_dev_script}
                className="input flex-1 text-xs font-mono"
                placeholder="bun run dev"
                onBlur={(e) => {
                  const val = e.target.value.trim();
                  if (val) {
                    updateProject(projectId, { customDevScript: val });
                  } else {
                    updateProject(projectId, { customDevScript: "" });
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                }}
              />
            )}
          </div>
          <div className="mt-1 flex items-center gap-3 text-[11px] text-text-secondary">
            {project.custom_dev_script ? (
              <>
                <span>Runs: <code className="rounded bg-hover px-1 font-mono">{project.custom_dev_script}</code></span>
                <button
                  onClick={() => updateProject(projectId, { customDevScript: "" })}
                  className="text-primary hover:underline"
                >Use npm script</button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <span><span className="font-medium">{project.package_manager || "npm"}</span> run <span className="font-medium">{project.dev_script || "dev"}</span></span>
                <button
                  onClick={() => {
                    const cmd = window.prompt("Enter custom command (e.g. bun run dev):");
                    if (cmd?.trim()) updateProject(projectId, { customDevScript: cmd.trim() });
                  }}
                  className="text-primary hover:underline"
                >Custom command</button>
              </div>
            )}
          </div>
          <div className="mt-3 flex items-center gap-2 border-t border-border pt-2">
            <span className="text-[11px] text-text-secondary">Node RAM:</span>
            <input
              type="range"
              min="0"
              max="8192"
              step="512"
              defaultValue={project.node_memory_mb || 0}
              onMouseUp={(e) => {
                const val = parseInt((e.target as HTMLInputElement).value);
                updateProject(projectId, { nodeMemoryMb: val });
              }}
              onKeyUp={(e) => {
                if (e.key === "ArrowUp" || e.key === "ArrowDown" || e.key === "ArrowLeft" || e.key === "ArrowRight") {
                  const val = parseInt((e.target as HTMLInputElement).value);
                  updateProject(projectId, { nodeMemoryMb: val });
                }
              }}
              className="flex-1 h-1.5 accent-primary cursor-pointer"
            />
            <input
              type="number"
              min="0"
              max="8192"
              step="512"
              defaultValue={project.node_memory_mb || 0}
              onBlur={(e) => {
                const val = parseInt(e.target.value) || 0;
                updateProject(projectId, { nodeMemoryMb: Math.max(0, Math.min(8192, val)) });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              }}
              className="input w-16 text-xs text-center"
            />
            <span className="text-[11px] text-text-secondary w-14">
              {project.node_memory_mb > 0 ? `${project.node_memory_mb} MB` : "Unlimited"}
            </span>
          </div>
        </div>
      )}

      {/* Toggles */}
      <div className="mb-4 flex gap-2">
        <button
          onClick={toggleHttps}
          className={`btn ${httpsEnabled ? "btn-success font-semibold" : ""}`}
        >
          {httpsEnabled ? <><Icon name="lock" size={14} /> HTTPS</> : <><Icon name="unlock" size={14} /> HTTP</>}
        </button>
        <button
          onClick={toggleMutagen}
          className={`btn ${mutagenSyncEnabled ? "btn-success font-semibold" : ""}`}
        >
          <Icon name="zap" size={14} /> Mutagen Sync
        </button>
      </div>

      {/* Logs */}
      <div className="card flex-1 flex flex-col overflow-hidden">
        <div className="panel-header flex items-center justify-between">
          <span>Logs — {project.name}</span>
          <div className="flex items-center gap-2">
            <select
              value={logFilter}
              onChange={(e) => setLogFilter(e.target.value)}
              className="select text-[11px] py-0.5"
            >
              <option value="all">All</option>
              <option value="errors">Errors</option>
            </select>
            <input
              type="text"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Search..."
              className="input w-[120px] text-[11px] py-0.5"
            />
            <button
              onClick={handlePause}
              className={`btn text-[11px] py-0.5 ${paused ? "border-warning/45 bg-warning/10 font-semibold text-warning" : ""}`}
            >
              {paused ? <><Icon name="play" size={14} /> ({newCount})</> : <Icon name="pause" size={14} />}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto font-mono text-xs p-2">
          {filtered.length === 0 ? (
            <div className="empty-state py-8">
              {logSearch ? "No matching logs." : `No logs for ${project.name} yet.`}
            </div>
          ) : (
              filtered.map((entry, i) => (
                <div
                  key={`${entry.timestamp}-${i}`}
                  className="group flex items-center gap-2 border-b border-border px-2 py-1 text-text-secondary transition-colors hover:bg-hover/50"
                >
                  <span className="w-[55px] shrink-0 text-text-secondary/70">[{entry.timestamp}]</span>
                  <span className="w-5 shrink-0"><Icon name={(levelIcon[entry.level] || "circle") as any} size={12} /></span>
                  <span className={`w-14 shrink-0 font-medium ${levelClass[entry.level] || ""}`}>
                    {entry.level}
                  </span>
                  <span className="flex-1">{entry.message}</span>
                  <button
                    onClick={() => navigator.clipboard.writeText(entry.message)}
                    className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-text-secondary/50 hover:text-text"
                    title="Copy message"
                  >
                    <Icon name="clipboardList" size={12} />
                  </button>
                </div>
              ))
          )}
          <div ref={logEndRef} />
        </div>

        <div className="flex items-center justify-between border-t border-border px-3 py-1.5 text-[11px] text-text-secondary">
          <span>{filtered.length} entries</span>
          <span className={projectLogs.length > 0 ? "text-success" : ""}>
            {projectLogs.length > 0 ? <><Icon name="circle" size={8} className="inline-block align-middle fill-current" /> <span className="align-middle">Live</span></> : <><Icon name="circle" size={8} className="inline-block align-middle" /> <span className="align-middle">Idle</span></>}
          </span>
        </div>
      </div>
    </div>
  );
}
