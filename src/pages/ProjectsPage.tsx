import { useState, useEffect, useRef, useCallback } from "react";
import { useProjectsStore } from "@/lib/stores/projectsStore";
import { useConfirmStore } from "@/lib/stores/confirmStore";
import Icon from "@/components/Common/Icon";
import AddProjectModal from "@/components/Projects/AddProjectModal";
import ProjectCard from "@/components/Projects/ProjectCard";

interface ProjectsPageProps {
  onProjectClick: (projectId: string) => void;
}

export default function ProjectsPage({ onProjectClick }: ProjectsPageProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [dragging, setDragging] = useState(false);
  const projects = useProjectsStore((s) => s.projects);
  const projectsLoading = useProjectsStore((s) => s.projectsLoading);
  const addProject = useProjectsStore((s) => s.addProject);
  const removeProject = useProjectsStore((s) => s.removeProject);
  const showConfirm = useConfirmStore((s) => s.showConfirm);
  const dragCounter = useRef(0);

  useEffect(() => {
    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      dragCounter.current++;
      if (e.dataTransfer?.types.includes("Files")) {
        setDragging(true);
      }
    };
    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragCounter.current--;
      if (dragCounter.current === 0) {
        setDragging(false);
      }
    };
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
    };

    document.addEventListener("dragenter", handleDragEnter);
    document.addEventListener("dragleave", handleDragLeave);
    document.addEventListener("dragover", handleDragOver);

    return () => {
      document.removeEventListener("dragenter", handleDragEnter);
      document.removeEventListener("dragleave", handleDragLeave);
      document.removeEventListener("dragover", handleDragOver);
    };
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    dragCounter.current = 0;

    const file = e.dataTransfer.files[0];
    if (!file) return;

    const folderPath = (file as any).path || file.name;
    const folderName = folderPath.split("/").pop() || "unnamed";

    try {
      await addProject(folderPath, folderName);
    } catch (e) {
      alert(`Failed to add project: ${e}`);
    }
  }, [addProject]);

  const handleRemove = (id: string, name: string) => {
    showConfirm(
      "Remove Project",
      `This will remove "${name}" from Devstack. Local files will not be deleted.`,
      () => removeProject(id)
    );
  };

  if (projectsLoading) {
    return (
      <div className="loading-state">Loading projects...</div>
    );
  }

  return (
    <div
      className="relative min-h-[60vh] w-full"
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
    >
      <div className="mb-6 flex items-center justify-between">
        <h1 className="page-title">
          Projects
          <span className="ml-2 text-sm font-normal text-text-secondary">
            ({projects.length})
          </span>
        </h1>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn btn-primary px-4 py-2 text-[13px]"
        >
          + Add Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="empty-state py-16">
          <Icon name="folder" size={32} />
          <div className="mb-1 font-semibold text-text">No projects yet</div>
          <div>Add a project or drag a folder here to get started.</div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              {...project}
              onClick={() => onProjectClick(project.id)}
              onRemove={() => handleRemove(project.id, project.name)}
            />
          ))}
        </div>
      )}

      {/* Drop zone overlay */}
      {dragging && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-primary/10 backdrop-blur-sm">
          <div className="rounded-2xl border-[3px] border-dashed border-primary bg-card px-16 py-12 text-center shadow-elevated">
            <Icon name="folderOpen" size={48} />
            <div className="mb-2 text-lg font-semibold text-text">
              Drop folder to add project
            </div>
            <div className="text-[13px] text-text-secondary">
              Release to add this folder as a Devstack project
            </div>
          </div>
        </div>
      )}

      {showAddModal && <AddProjectModal onClose={() => setShowAddModal(false)} />}
    </div>
  );
}
