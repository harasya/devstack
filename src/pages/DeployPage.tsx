import { useEffect, useState } from "react";
import { useDeployStore } from "@/lib/stores/deployStore";
import { useProjectsStore } from "@/lib/stores/projectsStore";
import { open } from "@tauri-apps/plugin-dialog";
import Icon from "@/components/Common/Icon";

export default function DeployPage() {
  const vpsConfig = useDeployStore((s) => s.vpsConfig);
  const deployments = useDeployStore((s) => s.deployments);
  const deploying = useDeployStore((s) => s.deploying);
  const fetchVpsConfig = useDeployStore((s) => s.fetchVpsConfig);
  const saveVpsConfig = useDeployStore((s) => s.saveVpsConfig);
  const testVpsConnection = useDeployStore((s) => s.testVpsConnection);
  const deployProject = useDeployStore((s) => s.deployProject);
  const fetchDeployments = useDeployStore((s) => s.fetchDeployments);
  const projects = useProjectsStore((s) => s.projects);

  const [host, setHost] = useState(vpsConfig.host);
  const [port, setPort] = useState(String(vpsConfig.port));
  const [user, setUser] = useState(vpsConfig.user);
  const [sshKeyPath, setSshKeyPath] = useState(vpsConfig.ssh_key_path);
  const [remoteDir, setRemoteDir] = useState(vpsConfig.remote_dir);
  const [dockerCompose, setDockerCompose] = useState(vpsConfig.docker_compose);
  const [connectionResult, setConnectionResult] = useState("");
  const [connectionLoading, setConnectionLoading] = useState(false);

  useEffect(() => {
    fetchVpsConfig();
    fetchDeployments();
  }, []);

  useEffect(() => {
    setHost(vpsConfig.host);
    setPort(String(vpsConfig.port));
    setUser(vpsConfig.user);
    setSshKeyPath(vpsConfig.ssh_key_path);
    setRemoteDir(vpsConfig.remote_dir);
    setDockerCompose(vpsConfig.docker_compose);
  }, [vpsConfig]);

  const handleSave = () => {
    saveVpsConfig({
      host,
      port: parseInt(port) || 22,
      user,
      ssh_key_path: sshKeyPath,
      remote_dir: remoteDir,
      docker_compose: dockerCompose,
    });
  };

  const handleTest = async () => {
    setConnectionLoading(true);
    setConnectionResult("");
    try {
      const result = await testVpsConnection();
      setConnectionResult(result);
    } catch (e) {
      setConnectionResult(`Failed: ${e}`);
    } finally {
      setConnectionLoading(false);
    }
  };

  return (
    <div>
      <h1 className="page-title mb-6">Deploy to VPS</h1>

      {/* VPS Config */}
      <div className="card mb-4 p-4">
        <div className="section-title mb-4">▼ Server Configuration</div>

        <div className="flex flex-col gap-3">
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="label">Host</label>
              <input
                type="text"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="192.168.1.100 or your-server.com"
                className="input box-border w-full"
              />
            </div>
            <div className="w-20">
              <label className="label">Port</label>
              <input
                type="number"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                className="input box-border w-full"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="label">User</label>
              <input
                type="text"
                value={user}
                onChange={(e) => setUser(e.target.value)}
                className="input box-border w-full"
              />
            </div>
            <div className="flex-[2]">
              <label className="label">SSH Key</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={sshKeyPath}
                  onChange={(e) => setSshKeyPath(e.target.value)}
                  className="input box-border flex-1"
                />
                <button
                  onClick={async () => {
                    const selected = await open({
                      multiple: false,
                      title: "Select SSH private key",
                      filters: [{ name: "All Files", extensions: ["*"] }],
                    });
                    if (selected) setSshKeyPath(selected);
                  }}
                  className="btn"
                >
                  Browse
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="label">Remote directory</label>
            <input
              type="text"
              value={remoteDir}
              onChange={(e) => setRemoteDir(e.target.value)}
              className="input box-border w-full"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="docker-compose"
              checked={dockerCompose}
              onChange={(e) => setDockerCompose(e.target.checked)}
              className="accent-primary"
            />
            <label htmlFor="docker-compose" className="cursor-pointer text-[13px]">
              Use docker-compose (auto build and run)
            </label>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button onClick={handleSave} className="btn btn-primary px-4 py-2 text-[13px]">
            Save Config
          </button>
          <button
            onClick={handleTest}
            disabled={connectionLoading}
            className="btn px-4 py-2 text-[13px]"
          >
            {connectionLoading ? "Testing..." : "Test Connection"}
          </button>
        </div>

        {connectionResult && (
          <div
            className={`mt-3 rounded-md px-3.5 py-2.5 font-mono text-[13px] ${
              connectionResult.startsWith("Connected")
                ? "bg-success/10 text-success"
                : "bg-error/10 text-error"
            }`}
          >
            {connectionResult}
          </div>
        )}
      </div>

      {/* Deploy Projects */}
      <div className="card mb-4 p-4">
        <div className="section-title mb-3">▼ Deploy a Project</div>

        {projects.length === 0 ? (
          <div className="p-6 text-center text-[13px] text-text-secondary">
            Add a project first to deploy it to your VPS.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {projects.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-lg border border-border px-3.5 py-2.5 transition-colors hover:bg-hover/50"
              >
                <div>
                  <div className="text-[13px] font-medium">{p.name}</div>
                  <div className="text-[11px] text-text-secondary">{p.domain}</div>
                </div>
                <button
                  onClick={() => deployProject(p.id, p.name, p.path)}
                  disabled={deploying[p.id]}
                  className="btn btn-primary"
                >
                  {deploying[p.id] ? "Deploying..." : "Deploy"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Deployments List */}
      <div className="card p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="section-title">▼ Deployed Projects</span>
          <button onClick={fetchDeployments} className="btn">
            Refresh
          </button>
        </div>

        {deployments.length === 0 ? (
          <div className="p-6 text-center text-[13px] text-text-secondary">
            {vpsConfig.host ? "No deployments yet. Deploy a project above." : "Configure a VPS server above to deploy."}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {deployments.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between rounded-lg border border-border px-3.5 py-2.5 transition-colors hover:bg-hover/50"
              >
                <div>
                  <div className="text-[13px] font-medium">{d.project_name}</div>
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-primary no-underline hover:underline"
                  >
                    {d.url}
                  </a>
                </div>
                <span
                  className={`badge ${
                    d.status === "deployed"
                      ? "badge-success"
                      : d.status === "failed"
                        ? "badge-error"
                        : "badge-warning"
                  }`}
                >
                  <Icon name="circle" size={8} className="fill-current" /> {d.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
