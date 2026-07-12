import { useState } from "react";
import { useStore } from "@/lib/store";

interface AddProjectModalProps {
  onClose: () => void;
}

export default function AddProjectModal({ onClose }: AddProjectModalProps) {
  const [source, setSource] = useState<"local" | "git">("local");
  const [name, setName] = useState("");
  const [path, setPath] = useState("");
  const [gitUrl, setGitUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const addProject = useStore((s) => s.addProject);

  const handleSubmit = async () => {
    setError("");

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
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          backgroundColor: "var(--color-card)",
          borderRadius: "12px",
          padding: "24px",
          width: "500px",
          maxWidth: "90vw",
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
          <h2 style={{ fontSize: "18px", fontWeight: 600, margin: 0 }}>Add Project</h2>
          <button
            onClick={onClose}
            style={{ background: "none", border: "none", cursor: "pointer", fontSize: "18px", color: "var(--color-text-secondary)" }}
            disabled={loading}
          >
            ✕
          </button>
        </div>

        <div style={{ display: "flex", gap: "8px", marginBottom: "20px" }}>
          <button
            onClick={() => setSource("local")}
            style={{
              flex: 1,
              padding: "8px",
              borderRadius: "8px",
              border: source === "local" ? "2px solid var(--color-primary)" : "1px solid var(--color-border)",
              background: source === "local" ? "var(--color-primary)" : "transparent",
              color: source === "local" ? "#fff" : "var(--color-text)",
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: 600,
            }}
          >
            Local folder
          </button>
          <button
            onClick={() => setSource("git")}
            style={{
              flex: 1,
              padding: "8px",
              borderRadius: "8px",
              border: source === "git" ? "2px solid var(--color-primary)" : "1px solid var(--color-border)",
              background: source === "git" ? "var(--color-primary)" : "transparent",
              color: source === "git" ? "#fff" : "var(--color-text)",
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: 600,
            }}
          >
            Git URL
          </button>
        </div>

        <div style={{ marginBottom: "12px" }}>
          <label style={{ fontSize: "12px", fontWeight: 500, display: "block", marginBottom: "4px" }}>
            Project name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="my-project (auto-filled from folder name)"
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              color: "var(--color-text)",
              fontSize: "13px",
              boxSizing: "border-box",
            }}
          />
        </div>

        {source === "git" ? (
          <div style={{ marginBottom: "16px" }}>
            <label style={{ fontSize: "12px", fontWeight: 500, display: "block", marginBottom: "4px" }}>Git URL</label>
            <input
              type="text"
              value={gitUrl}
              onChange={(e) => setGitUrl(e.target.value)}
              placeholder="https://github.com/user/repo.git"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid var(--color-border)",
                background: "transparent",
                color: "var(--color-text)",
                fontSize: "13px",
                boxSizing: "border-box",
              }}
            />
          </div>
        ) : (
          <div style={{ marginBottom: "16px" }}>
            <label style={{ fontSize: "12px", fontWeight: 500, display: "block", marginBottom: "4px" }}>Local folder</label>
            <input
              type="text"
              value={path}
              onChange={(e) => setPath(e.target.value)}
              placeholder="~/Projects/my-app"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid var(--color-border)",
                background: "transparent",
                color: "var(--color-text)",
                fontSize: "13px",
                boxSizing: "border-box",
              }}
            />
          </div>
        )}

        {error && (
          <div style={{ color: "var(--color-error)", fontSize: "12px", marginBottom: "12px", padding: "8px 12px", backgroundColor: "rgba(239,68,68,0.1)", borderRadius: "6px" }}>
            {error}
          </div>
        )}

        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
          <button
            onClick={onClose}
            disabled={loading}
            style={{
              padding: "10px 20px",
              borderRadius: "8px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              cursor: "pointer",
              fontSize: "13px",
              color: "var(--color-text)",
              opacity: loading ? 0.5 : 1,
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              padding: "10px 20px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: "var(--color-primary)",
              color: "#fff",
              cursor: loading ? "not-allowed" : "pointer",
              fontSize: "13px",
              fontWeight: 600,
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? "Adding..." : "Add Project"}
          </button>
        </div>
      </div>
    </div>
  );
}
