import { useState, useEffect } from "react";
import { useConfirmStore } from "@/lib/stores/confirmStore";
import { useSystemStore } from "@/lib/stores/systemStore";
import { useServicesStore } from "@/lib/stores/servicesStore";
import { useProjectsStore } from "@/lib/stores/projectsStore";
import { useDatabaseStore } from "@/lib/stores/databaseStore";
import { useDeployStore } from "@/lib/stores/deployStore";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useLogStream } from "@/hooks/useLogStream";
import { useWindowState } from "@/hooks/useWindowState";
import Sidebar from "@/components/Layout/Sidebar";
import Dashboard from "@/pages/Dashboard";
import ProjectsPage from "@/pages/ProjectsPage";
import ProjectDetailPage from "@/pages/ProjectDetailPage";
import SettingsPage from "@/pages/SettingsPage";
import LogsPage from "@/pages/LogsPage";
import DatabasePage from "@/pages/DatabasePage";
import DeployPage from "@/pages/DeployPage";
import AiProfilesPage from "@/pages/AiProfilesPage";
import SecretVaultPage from "@/pages/SecretVaultPage";
import TerminalPanel from "@/components/Layout/TerminalPanel";
import ConfirmDialog from "@/components/Common/ConfirmDialog";
import ToastContainer from "@/components/Common/ToastContainer";
import SetupDialog from "@/components/Common/SetupDialog";

export type Page = "dashboard" | "projects" | "project-detail" | "databases" | "deploy" | "settings" | "logs" | "ai-profiles" | "secret-vault";

function App() {
  const [currentPage, setCurrentPage] = useState<Page>("dashboard");
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const confirm = useConfirmStore((s) => s.confirm);
  const closeConfirm = useConfirmStore((s) => s.closeConfirm);
  const runDoctor = useSystemStore((s) => s.runDoctor);
  const doctorReport = useSystemStore((s) => s.doctorReport);
  const fetchServices = useServicesStore((s) => s.fetchServices);
  const fetchProjects = useProjectsStore((s) => s.fetchProjects);
  const fetchDbServers = useDatabaseStore((s) => s.fetchDbServers);
  const fetchDeployments = useDeployStore((s) => s.fetchDeployments);
  const fetchProxyInfo = useSystemStore((s) => s.fetchProxyInfo);
  const selectedProjectId = useProjectsStore((s) => s.selectedProjectId);
  const setSelectedProjectId = useProjectsStore((s) => s.setSelectedProjectId);

  // Window state persistence
  useWindowState(currentPage, setCurrentPage);

  // Log streaming
  useLogStream();

  // Keyboard shortcuts
  const toggleTerminal = () => setTerminalOpen((prev) => !prev);
  useKeyboardShortcuts(currentPage, setCurrentPage, toggleTerminal);

  // Initial load
  useEffect(() => {
    runDoctor();
    fetchServices();
    fetchProjects();
    fetchDbServers();
    fetchDeployments();
    fetchProxyInfo();
  }, []);

  // Check if setup needed
  useEffect(() => {
    if (doctorReport && !showSetup) {
      const needsSetup = doctorReport.missing_deps.length > 0
        || doctorReport.podman_machine === "not_initialized"
        || doctorReport.podman_machine === "stopped";
      if (needsSetup) {
        setShowSetup(true);
      }
    }
  }, [doctorReport]);

  // Health check polling every 10s (background — no loading flash)
  useEffect(() => {
    const interval = setInterval(() => {
      fetchServices(true);
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleNavigate = (page: Page) => {
    if (page !== "project-detail") {
      setSelectedProjectId(null);
    }
    setCurrentPage(page);
  };

  const handleProjectClick = (projectId: string) => {
    setSelectedProjectId(projectId);
    setCurrentPage("project-detail");
  };

  const handleBackToProjects = () => {
    setSelectedProjectId(null);
    setCurrentPage("projects");
  };

  const renderPage = () => {
    switch (currentPage) {
      case "dashboard":
        return <Dashboard />;
      case "projects":
        return <ProjectsPage onProjectClick={handleProjectClick} />;
      case "project-detail":
        return selectedProjectId ? (
          <ProjectDetailPage projectId={selectedProjectId} onBack={handleBackToProjects} />
        ) : (
          <ProjectsPage onProjectClick={handleProjectClick} />
        );
      case "settings":
        return <SettingsPage />;
      case "databases":
        return <DatabasePage />;
      case "deploy":
        return <DeployPage />;
      case "ai-profiles":
        return <AiProfilesPage />;
      case "secret-vault":
        return <SecretVaultPage />;
      case "logs":
        return <LogsPage />;
    }
  };

  return (
    <div className="flex h-screen w-full flex-col">
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          currentPage={currentPage === "project-detail" ? "projects" : currentPage}
          onNavigate={handleNavigate}
          onToggleTerminal={() => setTerminalOpen((v) => !v)}
        />
        <main className="flex-1 min-w-0 overflow-auto p-6">
          {renderPage()}
        </main>
      </div>
      {terminalOpen && (
        <TerminalPanel onClose={() => setTerminalOpen(false)} />
      )}
      {confirm.open && (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          variant="danger"
          confirmLabel="Yes"
          onConfirm={() => {
            confirm.onConfirm();
            closeConfirm();
          }}
          onCancel={closeConfirm}
        />
      )}
      <ToastContainer />
      {showSetup && doctorReport && (
        <SetupDialog
          report={doctorReport}
          onComplete={() => {
            setShowSetup(false);
            runDoctor();
          }}
        />
      )}
    </div>
  );
}

export default App;
