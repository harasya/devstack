import { useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import Sidebar from "@/components/Layout/Sidebar";
import Dashboard from "@/pages/Dashboard";
import ProjectsPage from "@/pages/ProjectsPage";
import SettingsPage from "@/pages/SettingsPage";
import LogsPage from "@/pages/LogsPage";
import TerminalPanel from "@/components/Layout/TerminalPanel";
import ConfirmDialog from "@/components/Common/ConfirmDialog";
import ToastContainer from "@/components/Common/ToastContainer";

export type Page = "dashboard" | "projects" | "settings" | "logs";

function App() {
  const [currentPage, setCurrentPage] = useState<Page>("dashboard");
  const [terminalOpen, setTerminalOpen] = useState(false);
  const confirm = useStore((s) => s.confirm);
  const closeConfirm = useStore((s) => s.closeConfirm);
  const runDoctor = useStore((s) => s.runDoctor);
  const fetchServices = useStore((s) => s.fetchServices);

  // Initial load
  useEffect(() => {
    runDoctor();
    fetchServices();
  }, []);

  // Health check polling every 10s
  useEffect(() => {
    const interval = setInterval(() => {
      fetchServices();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const renderPage = () => {
    switch (currentPage) {
      case "dashboard":
        return <Dashboard />;
      case "projects":
        return <ProjectsPage />;
      case "settings":
        return <SettingsPage />;
      case "logs":
        return <LogsPage />;
    }
  };

  return (
    <div style={{ display: "flex", height: "100vh", flexDirection: "column" }}>
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <Sidebar
          currentPage={currentPage}
          onNavigate={setCurrentPage}
          onToggleTerminal={() => setTerminalOpen((v) => !v)}
        />
        <main style={{ flex: 1, overflow: "auto", padding: "24px" }}>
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
    </div>
  );
}

export default App;
