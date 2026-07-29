import { useState } from "react";
import { useProjectsStore } from "@/lib/stores/projectsStore";
import * as api from "@/lib/api";
import { open } from "@tauri-apps/plugin-dialog";
import Icon from "@/components/Common/Icon";

const templates = [
  { id: "laravel", label: "Laravel", desc: "PHP 8.2 · MySQL · Redis", icon: "zap" },
  { id: "wordpress", label: "WordPress", desc: "PHP 8.2 · MySQL · Apache", icon: "circle" },
  { id: "nextjs", label: "Next.js", desc: "Next.js · Node.js", icon: "triangle" },
];

interface AddProjectModalProps {
  onClose: () => void;
}

export default function AddProjectModal({ onClose }: AddProjectModalProps) {
  const [source, setSource] = useState<"local" | "git" | "template">("local");
  const [name, setName] = useState("");
  const [path, setPath] = useState("");
  const [gitUrl, setGitUrl] = useState("");
  const [template, setTemplate] = useState("laravel");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const addProject = useProjectsStore((s) => s.addProject);

  const handleSubmit = async () => {
    setError("");

    if (source === "template") {
      const projectName = name || `my-${template}-app`;
      const projectPath = path || `~/Devstack/projects/${projectName}`;
      if (!projectName) {
        setError("Project name is required");
        return;
      }
      setLoading(true);
      try {
        await api.scaffoldProject(template, projectName, projectPath);
        // scaffold_project already saves to backend — just refresh the list
        await useProjectsStore.getState().fetchProjects();
        onClose();
      } catch (e) {
        setError(String(e));
      } finally {
        setLoading(false);
      }
      return;
    }

    const projectPath = source === "git" ? gitUrl : path;
    const projectName = name || projectPath.split("/").pop() || "unnamed";

    if (!projectPath) {
      setError(source === "git" ? "Git URL is required" : "Folder path is required");
      return;
    }

    setLoading(true);
    try {
      await addProject(projectPath, projectName);
      onClose();
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal w-[500px] max-w-[90vw] p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">Add Project</h2>
          <button
            onClick={onClose}
            className="cursor-pointer rounded-md border-none bg-transparent p-1 text-lg text-text-secondary transition-colors hover:bg-hover hover:text-text"
            disabled={loading}
            aria-label="Close modal"
          >
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="segmented mb-5">
          {(["local", "git", "template"] as const).map((s) => (
            <button
              key={s}
              data-active={source === s}
              onClick={() => setSource(s)}
              className="py-1.5! text-[13px]!"
            >
              {s === "local" ? "Local folder" : s === "git" ? "Git URL" : "Template"}
            </button>
          ))}
        </div>

        <div className="mb-3">
          <label className="label">Project name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="my-project (auto-filled from folder name)"
            className="input w-full px-3 py-2.5"
          />
        </div>

        {source === "template" ? (
          <div className="mb-4">
            <label className="label mb-2">Scaffold from template</label>
            <div className="mb-3 flex flex-col gap-1.5">
              {templates.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTemplate(t.id)}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-[13px] transition-colors ${
                    template === t.id
                      ? "border-primary bg-primary/10"
                      : "border-border hover:bg-hover"
                  }`}
                >
                  <span>{t.icon === "circle" ? <Icon name="circle" size={20} className="text-blue-500 fill-blue-500" /> : t.icon === "triangle" ? <Icon name="triangle" size={20} className="fill-current" /> : <Icon name="zap" size={20} />}</span>
                  <div>
                    <div className="font-semibold">{t.label}</div>
                    <div className="mt-0.5 text-[11px] text-text-secondary">{t.desc}</div>
                  </div>
                </button>
              ))}
            </div>
            <div className="mb-2">
              <label className="label">Output path (optional)</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={path}
                  onChange={(e) => setPath(e.target.value)}
                  placeholder={`~/Devstack/projects/my-${template}-app`}
                  className="input flex-1 px-3 py-2.5"
                />
                <button
                  onClick={async () => {
                    const selected = await open({ directory: true, multiple: false, title: "Select output folder" });
                    if (selected) setPath(selected);
                  }}
                  className="btn h-auto self-stretch px-3.5 text-[13px]"
                >
                  Browse
                </button>
              </div>
            </div>
          </div>
        ) : source === "git" ? (
          <div className="mb-4">
            <label className="label">Git URL</label>
            <input
              type="text"
              value={gitUrl}
              onChange={(e) => setGitUrl(e.target.value)}
              placeholder="https://github.com/user/repo.git"
              className="input w-full px-3 py-2.5"
            />
          </div>
        ) : (
          <div className="mb-4">
            <label className="label">Local folder</label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={path}
                onChange={(e) => setPath(e.target.value)}
                placeholder="~/Projects/my-app"
                className="input flex-1 px-3 py-2.5"
              />
              <button
                onClick={async () => {
                  const selected = await open({ directory: true, multiple: false, title: "Select project folder" });
                  if (selected) setPath(selected);
                }}
                className="btn h-auto self-stretch px-3.5 text-[13px]"
              >
                Browse
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-3 rounded-md bg-error/10 px-3 py-2 text-xs text-error">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            disabled={loading}
            className="btn px-5 py-2.5 text-[13px]"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="btn btn-primary px-5 py-2.5 text-[13px]"
          >
            {loading ? "Adding..." : "Add Project"}
          </button>
        </div>
      </div>
    </div>
  );
}
