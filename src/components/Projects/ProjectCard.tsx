import { useState, useEffect, useRef } from "react";
import * as api from "@/lib/api";
import type { DetectedEditor } from "@/lib/api";
import { useProjectsStore } from "@/lib/stores/projectsStore";
import { useMutagenStore } from "@/lib/stores/mutagenStore";
import { useConfirmStore } from "@/lib/stores/confirmStore";
import { useSystemStore } from "@/lib/stores/systemStore";
import { openUrl } from "@/lib/open-url";
import Icon from "@/components/Common/Icon";

interface ProjectCardProps {
  id: string;
  name: string;
  path: string;
  domain: string;
  status: "running" | "stopped";
  stack: string;
  web_server?: string;
  package_manager: string;
  onClick: () => void;
  onRemove: () => void;
}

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

export default function ProjectCard({ id, name, path, domain, status, stack, web_server, package_manager, onClick, onRemove }: ProjectCardProps) {
  const [httpsEnabled, setHttpsEnabled] = useState(false);
  const mutagenSyncEnabled = useMutagenStore((s) => s.mutagenSyncEnabled[id]);
  const setMutagenSync = useMutagenStore((s) => s.setMutagenSync);
  const projectStatus = useProjectsStore((s) => s.projectStatuses[id]) || status;
  const startProject = useProjectsStore((s) => s.startProject);
  const stopProject = useProjectsStore((s) => s.stopProject);
  const restartProject = useProjectsStore((s) => s.restartProject);
  const showConfirm = useConfirmStore((s) => s.showConfirm);
  const proxyPort = useSystemStore((s) => s.proxyPort);

  const isStarting = projectStatus === "starting";
  const isStopping = projectStatus === "stopping";
  const isRunning = projectStatus === "running";
  const isStopped = projectStatus === "stopped";
  const isBusy = isStarting || isStopping;
  const updateProject = useProjectsStore((s) => s.updateProject);
  const isNodeProject = stack.includes("Node.js") || stack.includes("Nuxt") || stack.includes("Next.js") || stack.includes("Vite") || stack.includes("SvelteKit") || stack.includes("Remix") || stack.includes("Angular");

  const [editors, setEditors] = useState<DetectedEditor[]>([]);
  const [showEditorMenu, setShowEditorMenu] = useState(false);
  const [showOpenMenu, setShowOpenMenu] = useState(false);
  const [directPort, setDirectPort] = useState<number | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const openRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.detectEditors().then(setEditors).catch(() => {});
    api.getProjectPort(id).then(setDirectPort).catch(() => {});
  }, [id]);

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

  const toggleHttps = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (httpsEnabled) { await api.disableHttps(id); }
      else { await api.enableHttps(id); }
      setHttpsEnabled(!httpsEnabled);
    } catch (err) {
      alert(`Could not ${httpsEnabled ? "disable" : "enable"} HTTPS: ${err}`);
    }
  };

  const toggleMutagen = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (mutagenSyncEnabled) {
        await api.disableMutagenSync(id);
        setMutagenSync(id, false);
      } else {
        await api.enableMutagenSync(id, path);
        setMutagenSync(id, true);
      }
    } catch (err) {
      alert(`Mutagen sync failed: ${err}`);
    }
  };

  const statusBadge = isStarting
    ? "badge-warning"
    : isRunning
      ? "badge-success"
      : isStopping
        ? "badge-warning"
        : "badge-muted";

  return (
    <div className="card card-interactive cursor-pointer p-4" onClick={onClick}>
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-[15px] font-semibold">{name}</span>
          <span className={`badge ${statusBadge} inline-flex items-center gap-1`}>
            {isStarting ? <><Icon name="loader" size={12} className="animate-spin" /> Starting...</>
              : isRunning ? <><Icon name="circle" size={8} className="fill-current" /> Running</>
              : isStopping ? <><Icon name="loader" size={12} className="animate-spin" /> Stopping...</>
              : <><Icon name="circle" size={8} /> Stopped</>}
          </span>
        </div>
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
          {isStopped && !isBusy && (
            <button onClick={() => startProject(id)} className="btn btn-success px-2.5" title="Start">
              <Icon name="play" size={14} />
            </button>
          )}
          {isRunning && !isBusy && (
            <button
              onClick={() => showConfirm("Stop Project", `Stop ${name}?`, () => stopProject(id))}
              className="btn px-2.5" title="Stop"
            >
              <Icon name="square" size={14} />
            </button>
          )}
          {isBusy && (
            <button disabled className="btn px-2.5 opacity-50">
              <Icon name="loader" size={14} className="animate-spin" />
            </button>
          )}
          <button
            onClick={() => showConfirm("Restart Project", `Restart ${name}?`, () => restartProject(id))}
            disabled={isBusy || isStopped}
            className="btn px-2.5" title="Restart"
          >
            <Icon name="refreshCw" size={14} />
          </button>
        </div>
      </div>

      {/* Progress bar when starting */}
      {isStarting && (
        <div className="mb-2 h-1 w-full overflow-hidden rounded-full bg-hover">
          <div className="h-full animate-pulse rounded-full bg-primary" style={{ width: "60%" }} />
        </div>
      )}

      <div className="mb-1 flex items-center gap-1 text-xs text-text-secondary"><Icon name="folder" size={14} /> {path}</div>
      <div className="mb-2 text-xs text-text-secondary">{stack}</div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[13px] font-medium text-primary"><Icon name="globe" size={14} /> {domain}</span>
          {isNodeProject && (
            <div className="flex gap-0.5 rounded-md border border-border p-0.5" onClick={(e) => e.stopPropagation()}>
              {["npm", "pnpm", "yarn"].map((pm) => (
                <button
                  key={pm}
                  onClick={() => updateProject(id, { packageManager: pm })}
                  className={`px-1.5 py-0.5 text-[11px] rounded transition ${
                    package_manager === pm
                      ? "bg-primary text-white font-semibold"
                      : "text-text-secondary hover:text-text"
                  }`}
                >
                  {pm}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button onClick={toggleHttps} className={`btn ${httpsEnabled ? "btn-success font-semibold" : ""}`}>
            {httpsEnabled ? <Icon name="lock" size={14} /> : <Icon name="unlock" size={14} />}
          </button>
          <button onClick={toggleMutagen} className={`btn ${mutagenSyncEnabled ? "btn-success font-semibold" : ""}`} title="Mutagen sync">
            <Icon name="zap" size={14} />
          </button>
          <div className="relative" ref={openRef}>
            <button
              onClick={(e) => { e.stopPropagation(); setShowOpenMenu(!showOpenMenu); }}
              disabled={!isRunning}
              className="btn"
              title="Open project"
            >
              Open <Icon name="chevronDown" size={12} />
            </button>
            {showOpenMenu && (
              <div className="absolute right-0 top-full z-50 mt-1 min-w-[200px] rounded-lg border border-border bg-card py-1 shadow-elevated">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowOpenMenu(false);
                    openUrl(getProjectUrl(domain, web_server, proxyPort));
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-text hover:bg-hover"
                >
                  <Icon name="globe" size={12} />
                  <span className="flex-1 text-left">Proxy</span>
                  <span className="text-[10px] text-text-secondary">{getProjectUrl(domain, web_server, proxyPort).replace(/^https?:\/\//, "")}</span>
                </button>
                {isNodeProject && directPort !== null && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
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
              onClick={(e) => { e.stopPropagation(); setShowEditorMenu(!showEditorMenu); }}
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
                    onClick={async (e) => {
                      e.stopPropagation();
                      setShowEditorMenu(false);
                      try {
                        await api.openInEditor(ed.id, path);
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
          <button onClick={(e) => { e.stopPropagation(); onRemove(); }} className="btn btn-danger">
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}
