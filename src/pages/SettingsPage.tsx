import { useEffect, useState } from "react";
import { useSystemStore } from "@/lib/stores/systemStore";
import { useMutagenStore } from "@/lib/stores/mutagenStore";
import { useThemeStore } from "@/lib/theme";
import * as api from "@/lib/api";
import { check } from "@tauri-apps/plugin-updater";
import type { PhpExtension } from "@/lib/types";
import Icon from "@/components/Common/Icon";

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border py-3 text-[13px]">
      <span className="font-medium">{label}</span>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card mb-4 p-4">
      <div className="section-title mb-3">▼ {title}</div>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const doctorReport = useSystemStore((s) => s.doctorReport);
  const [dnsStatus, setDnsStatus] = useState("");
  const [portValues, setPortValues] = useState<Record<string, string>>({});
  const [licenseInfo, setLicenseInfo] = useState("");
  const [updateInfo, setUpdateInfo] = useState<string | null>(null);
  const [updateLoading, setUpdateLoading] = useState(false);
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const mutagenStatus = useMutagenStore((s) => s.mutagenStatus);
  const fetchMutagenStatus = useMutagenStore((s) => s.fetchMutagenStatus);
  const mutagenInstall = useMutagenStore((s) => s.mutagenInstall);
  const [phpExtensions, setPhpExtensions] = useState<PhpExtension[]>([]);
  const [phpExtLoading, setPhpExtLoading] = useState(false);
  const [port80Enabled, setPort80Enabled] = useState(false);

  // VS Code Extension auto-deploy
  const [vscodePat, setVscodePat] = useState("");
  const [patMsg, setPatMsg] = useState("");
  const [extBuilding, setExtBuilding] = useState(false);
  const [extPublishing, setExtPublishing] = useState(false);
  const [extOutput, setExtOutput] = useState("");

  useEffect(() => {
    api.getVscodePat().then(setVscodePat).catch(() => {});
    api.getPort80Enabled().then(setPort80Enabled).catch(() => {});
    api.dnsStatus().then(setDnsStatus).catch(() => setDnsStatus("Not configured"));
    api.licenseStatus().then((l) => setLicenseInfo(l.tier)).catch(() => setLicenseInfo("free"));
    fetchMutagenStatus();
  }, []);

  // VS Code Extension handlers
  const handleSavePat = async () => {
    try {
      await api.setVscodePat(vscodePat);
      setPatMsg("PAT tersimpan!");
      setTimeout(() => setPatMsg(""), 3000);
    } catch (e) {
      setPatMsg(`Error: ${e}`);
    }
  };

  const handleBuildExt = async () => {
    setExtBuilding(true);
    setExtOutput("");
    try {
      const result = await api.buildExtension();
      setExtOutput(result);
    } catch (e) {
      setExtOutput(`Error: ${e}`);
    } finally {
      setExtBuilding(false);
    }
  };

  const handlePublishExt = async () => {
    setExtPublishing(true);
    setExtOutput("");
    try {
      const result = await api.publishExtension();
      setExtOutput(result);
    } catch (e) {
      setExtOutput(`Error: ${e}`);
    } finally {
      setExtPublishing(false);
    }
  };

  return (
    <div className="w-full">
      <h1 className="page-title mb-6">Settings</h1>

      <Section title="System">
        <SettingRow label="OS">
          <span className="text-[13px] text-text-secondary">
            {doctorReport?.os ?? "Unknown"} ({doctorReport?.arch ?? "?"})
          </span>
        </SettingRow>
        <SettingRow label="RAM">
          <span className="text-[13px] text-text-secondary">
            {doctorReport?.ram_free_gb ?? "?"}GB free / {doctorReport?.ram_total_gb ?? "?"}GB total
          </span>
        </SettingRow>
        <SettingRow label="Disk (free)">
          <span className="text-[13px] text-text-secondary">
            {doctorReport?.disk_free ?? "?"}
          </span>
        </SettingRow>
        <SettingRow label="Podman machine">
          <span
            className={`text-[13px] font-medium ${
              doctorReport?.podman_machine === "running" ? "text-success" : "text-warning"
            }`}
          >
            {doctorReport?.podman_machine ?? "unknown"}
          </span>
        </SettingRow>
        <SettingRow label="Dependencies">
          <span className={`text-[13px] font-medium ${doctorReport?.missing_deps?.length ? "text-error" : "text-success"}`}>
            {doctorReport?.missing_deps?.length ? `Missing: ${doctorReport.missing_deps}` : "All installed"}
          </span>
        </SettingRow>
      </Section>

      <Section title="Appearance">
        <SettingRow label="Theme">
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as "light" | "dark" | "system")}
            className="select text-xs"
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </SettingRow>
      </Section>

      <Section title="Ports">
        <SettingRow label="Proxy Port (80 → 8080)">
          <div className="flex items-center gap-2">
            <label className="toggle">
              <input
                type="checkbox"
                checked={port80Enabled}
                onChange={async (e) => {
                  const enable = e.target.checked;
                  try {
                    await api.togglePort80(enable);
                    setPort80Enabled(enable);
                  } catch {
                    setPort80Enabled(!enable);
                  }
                }}
              />
              <span className="toggle-track">
                <span className="toggle-thumb" />
              </span>
            </label>
            <span className="text-xs text-text-secondary">{port80Enabled ? "Active" : "Inactive"}</span>
          </div>
        </SettingRow>
        <div className="mb-2 border-b border-border pb-2 text-xs text-text-secondary">
          {port80Enabled
            ? "Access projects via http://&lt;domain&gt;.test:80/ (no port suffix needed)"
            : "Access projects via http://&lt;domain&gt;.test:8080/"}
        </div>
        {([
          ["Apache", "8080"],
          ["Nginx", "8081"],
          ["MySQL", "3307"],
          ["MariaDB", "3308"],
          ["MongoDB", "27018"],
          ["Redis", "6380"],
          ["phpMyAdmin", "8082"],
          ["Mailpit UI", "8025"],
          ["Mailpit SMTP", "1025"],
        ] as [string, string][]).map(([service, port]) => {
          const currentVal = portValues[service] ?? port;
          const portNum = parseInt(currentVal);
          const hasConflict = doctorReport?.port_conflicts?.includes(portNum) || (currentVal !== port && !/^\d+$/.test(currentVal));
          return (
            <SettingRow key={service} label={service}>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={currentVal}
                  onChange={async (e) => {
                    const val = e.target.value;
                    setPortValues((prev) => ({ ...prev, [service]: val }));
                    const num = parseInt(val);
                    if (!isNaN(num) && val === String(num) && num > 0 && num < 65536) {
                      try {
                        await api.setPort(service, num);
                      } catch { /* ignore */ }
                    }
                  }}
                  className="input w-20 text-center text-xs"
                />
                {hasConflict ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-error"><Icon name="circle" size={8} className="fill-current" /> Invalid</span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-success"><Icon name="circle" size={8} className="fill-current" /> Free</span>
                )}
              </div>
            </SettingRow>
          );
        })}
        <div className="mt-2 flex gap-2">
          <button
            onClick={async () => {
              try {
                const conflicts = await api.checkConflicts();
                if (conflicts.length > 0) {
                  alert(`Port conflicts: ${conflicts.map((c) => `${c.port} (used by ${c.used_by})`).join(", ")}`);
                } else {
                  alert("No port conflicts detected.");
                }
              } catch {
                alert("Could not check ports.");
              }
            }}
            className="btn"
          >
            Check Ports
          </button>
        </div>
      </Section>

      <Section title="DNS">
        <SettingRow label="Status">
          <span className={`text-[13px] ${dnsStatus.includes("running") ? "text-success" : "text-text-secondary"}`}>
            {dnsStatus}
          </span>
        </SettingRow>
        <div className="mt-2 flex gap-2">
          <button
            onClick={async () => {
              try {
                const result = await api.setupDns();
                alert(result);
                setDnsStatus("running");
              } catch (e) {
                alert(`DNS setup failed: ${e}`);
              }
            }}
            className="btn"
          >
            Setup DNS
          </button>
          <button
            onClick={async () => {
              try {
                const result = await api.removeDns();
                alert(result);
                setDnsStatus("Not configured");
              } catch (e) {
                alert(`DNS removal failed: ${e}`);
              }
            }}
            className="btn"
          >
            Remove DNS
          </button>
        </div>
      </Section>

      <Section title="SSL / Certificates">
        <SettingRow label="CA Certificate">
          <div className="flex gap-1.5">
            <button
              onClick={async () => {
                try {
                  const result = await api.installCertCa();
                  alert(result);
                } catch (e) {
                  alert(`Failed to install CA: ${e}`);
                }
              }}
              className="btn"
            >
              Install CA
            </button>
          </div>
        </SettingRow>
        <SettingRow label="Auto HTTPS for projects">
          <span className="text-xs text-text-secondary">
            Toggle HTTPS per project from the Projects page
          </span>
        </SettingRow>
      </Section>

      <Section title="Mutagen Sync">
        <SettingRow label="Status">
          <span className={`inline-flex items-center gap-1 text-[13px] font-medium ${mutagenStatus?.installed ? "text-success" : "text-text-secondary"}`}>
            {mutagenStatus?.installed ? <><Icon name="circle" size={8} className="fill-current" /> {mutagenStatus.version}</> : <><Icon name="circle" size={8} /> Not installed</>}
          </span>
        </SettingRow>
        {mutagenStatus?.installed && (
          <SettingRow label="Active sessions">
            <span className="text-[13px] text-text-secondary">
              {mutagenStatus.sessions.length > 0
                ? `${mutagenStatus.sessions.length} session(s)`
                : "No active sync sessions"}
            </span>
          </SettingRow>
        )}
        <div className="mt-2 flex gap-2">
          {!mutagenStatus?.installed ? (
            <button onClick={mutagenInstall} className="btn">
              Install Mutagen
            </button>
          ) : (
            <button onClick={fetchMutagenStatus} className="btn">
              Refresh Status
            </button>
          )}
        </div>
        <div className="mt-2 py-2 text-xs text-text-secondary">
          Mutagen provides high-performance file synchronization between macOS and the Podman VM.
          Enable it per project from the Projects page for large codebases (Laravel, WordPress, etc.).
        </div>
      </Section>

      <Section title="Updates">
        <SettingRow label="Current version">
          <span className="text-[13px] text-text-secondary">
            v1.0.0
          </span>
        </SettingRow>
        <div className="mt-2 flex gap-2">
          <button
            onClick={async () => {
              setUpdateLoading(true);
              setUpdateInfo(null);
              try {
                const update = await check();
                if (update?.available) {
                  setUpdateInfo(`Update v${update.version} available: ${update.body || "No release notes."}`);
                  await update.downloadAndInstall();
                } else {
                  setUpdateInfo("You're up to date!");
                }
              } catch (e) {
                setUpdateInfo(`Update check failed: ${e}`);
              } finally {
                setUpdateLoading(false);
              }
            }}
            disabled={updateLoading}
            className="btn"
          >
            {updateLoading ? "Checking..." : "Check for Updates"}
          </button>
        </div>
        {updateInfo && (
          <div
            className={`mt-2 rounded-md px-3 py-2 text-xs ${
              updateInfo.includes("up to date")
                ? "bg-success/10 text-success"
                : updateInfo.includes("failed")
                  ? "bg-error/10 text-error"
                  : "bg-primary/10 text-primary"
            }`}
          >
            {updateInfo}
          </div>
        )}
      </Section>

      <Section title="PHP Extensions">
        <div className="mb-3 flex gap-2">
          <button
            onClick={async () => {
              setPhpExtLoading(true);
              try {
                const exts = await api.listPhpExtensions();
                setPhpExtensions(exts);
              } catch (e) {
                alert(`Failed to load extensions: ${e}`);
              } finally {
                setPhpExtLoading(false);
              }
            }}
            disabled={phpExtLoading}
            className="btn"
          >
            {phpExtLoading ? "Loading..." : "Load Extensions"}
          </button>
          {phpExtensions.length > 0 && (
            <button
              onClick={async () => {
                const enabled = phpExtensions.filter((e) => e.enabled).map((e) => e.name);
                try {
                  const result = await api.applyPhpExtensions(enabled);
                  alert(result);
                } catch (e) {
                  alert(`Failed to apply extensions: ${e}`);
                }
              }}
              className="btn btn-primary"
            >
              Apply Changes
            </button>
          )}
        </div>
        {phpExtensions.length > 0 ? (
          <div className="flex max-h-[300px] flex-col gap-1 overflow-auto">
            {phpExtensions.map((ext) => (
              <div
                key={ext.name}
                className="flex items-center justify-between rounded-md border border-border px-2.5 py-1.5 text-xs"
              >
                <div>
                  <span className="mr-1.5 font-medium">{ext.name}</span>
                  <span className="text-[11px] text-text-secondary">{ext.description}</span>
                  {ext.built_in ? null : (
                    <span className="badge badge-warning ml-1.5 text-[10px]">
                      EXT
                    </span>
                  )}
                </div>
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={ext.enabled}
                    onChange={async (e) => {
                      const enabled = e.target.checked;
                      setPhpExtensions((prev) =>
                        prev.map((p) => (p.name === ext.name ? { ...p, enabled } : p)),
                      );
                      try {
                        await api.togglePhpExtension(ext.name, enabled);
                      } catch {}
                    }}
                  />
                  <span className="toggle-track">
                    <span className="toggle-thumb" />
                  </span>
                </label>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-3 text-xs text-text-secondary">
            Click "Load Extensions" to see available PHP extensions.
          </div>
        )}
      </Section>

      <Section title="VS Code Extension">
        <SettingRow label="Publisher">
          <span className="text-[13px] text-text-secondary">harasya</span>
        </SettingRow>
        <SettingRow label="Extension">
          <span className="text-[13px] text-text-secondary">AI Profiles for Devstack</span>
        </SettingRow>
        <SettingRow label="Registry">
          <span className="text-[13px] text-text-secondary">open-vsx.org</span>
        </SettingRow>
        <div className="border-b border-border py-3 text-[13px]">
          <div className="font-medium mb-1">Open VSX Token</div>
          <div className="text-[11px] text-text-secondary mb-2">
            Buat token di <a className="text-primary underline" href="https://open-vsx.org/user-settings/tokens" target="_blank">open-vsx.org/user-settings/tokens</a>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="password"
              className="input flex-1 font-mono text-xs"
              placeholder="token-xxxx..."
              value={vscodePat}
              onChange={(e) => setVscodePat(e.target.value)}
            />
            <button className="btn btn-primary text-xs" onClick={handleSavePat} disabled={!vscodePat}>
              Simpan
            </button>
          </div>
          {patMsg && <div className="text-xs text-success mt-1">{patMsg}</div>}
        </div>
        <div className="flex items-center gap-3 pt-3">
          <button
            className="btn"
            onClick={handleBuildExt}
            disabled={extBuilding}
          >
            {extBuilding ? "⏳ Building..." : "🔧 Build VSIX"}
          </button>
          <button
            className="btn btn-primary"
            onClick={handlePublishExt}
            disabled={extPublishing}
          >
            {extPublishing ? "⏳ Publishing..." : "🚀 Build & Publish ke Open VSX"}
          </button>
        </div>
        {extOutput && (
          <pre className="mt-3 rounded-md bg-black/10 p-3 text-[11px] leading-relaxed overflow-auto max-h-[200px] whitespace-pre-wrap">
            {extOutput}
          </pre>
        )}
      </Section>

      <Section title="License">
        <SettingRow label="Status">
          <span
            className={`inline-flex items-center gap-1 text-[13px] font-medium ${
              licenseInfo === "pro" ? "text-success" : "text-text-secondary"
            }`}
          >
            {licenseInfo === "pro" ? <><Icon name="circle" size={8} className="fill-current" /> Pro</> : <><Icon name="circle" size={8} /> Free — 1 project limit</>}
          </span>
        </SettingRow>
        <SettingRow label="License key">
          <input
            type="text"
            placeholder="DEVS-XXXX-XXXX-XXXX"
            className="input w-[200px] font-mono text-xs"
          />
        </SettingRow>
        <button
          onClick={async () => {
            try {
              const result = await api.validateLicense("test-license-key");
              if (result.tier === "pro") {
                setLicenseInfo("pro");
                alert("License activated! All Pro features unlocked.");
              }
            } catch {
              alert("Invalid license key.");
            }
          }}
          className="btn mt-2"
        >
          Activate
        </button>
      </Section>

      <Section title="Advanced">
        <button
          onClick={async () => {
            const ok = window.confirm("Uninstall Devstack?\n\nThis will stop all services and remove the Podman VM. Data in ~/Devstack/data will be kept.");
            if (ok) {
              try {
                const result = await api.uninstall();
                alert(result);
              } catch (e) {
                alert(`Uninstall failed: ${e}`);
              }
            }
          }}
          className="btn btn-danger px-5 py-2.5 text-[13px]"
        >
          Uninstall Devstack
        </button>
      </Section>
    </div>
  );
}
