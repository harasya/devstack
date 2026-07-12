import { useState } from "react";
import { useStore } from "@/lib/store";
import AddProjectModal from "@/components/Projects/AddProjectModal";
import ProjectCard from "@/components/Projects/ProjectCard";

export default function ProjectsPage() {
  const [showAddModal, setShowAddModal] = useState(false);
  const projects = useStore((s) => s.projects);
  const projectsLoading = useStore((s) => s.projectsLoading);
  const removeProject = useStore((s) => s.removeProject);
  const showConfirm = useStore((s) => s.showConfirm);

  const handleRemove = (id: string, name: string) => {
    showConfirm(
      "Remove Project",
      `This will remove "${name}" from Devstack. Local files will not be deleted.`,
      () => removeProject(id)
    );
  };

  if (projectsLoading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "60vh", color: "var(--color-text-secondary)", fontSize: "14px" }}>
        Loading projects...
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "24px" }}>
        <h1 style={{ fontSize: "20px", fontWeight: 700, margin: 0 }}>
          Projects
          <span style={{ fontSize: "14px", fontWeight: 400, color: "var(--color-text-secondary)", marginLeft: "8px" }}>
            ({projects.length})
          </span>
        </h1>
        <button
          onClick={() => setShowAddModal(true)}
          style={{
            padding: "8px 16px",
            borderRadius: "8px",
            border: "none",
            backgroundColor: "var(--color-primary)",
            color: "#fff",
            cursor: "pointer",
            fontSize: "13px",
            fontWeight: 600,
          }}
        >
          + Add Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "64px 24px",
            color: "var(--color-text-secondary)",
            fontSize: "14px",
          }}
        >
          <div style={{ fontSize: "32px", marginBottom: "12px" }}>📁</div>
          <div style={{ fontWeight: 600, marginBottom: "4px" }}>No projects yet</div>
          <div>Add a project to get started with your local development.</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              {...project}
              onRemove={() => handleRemove(project.id, project.name)}
            />
          ))}
        </div>
      )}

      {showAddModal && <AddProjectModal onClose={() => setShowAddModal(false)} />}
    </div>
  );
}
