import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import * as api from "@/lib/api";

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "12px 0",
        borderBottom: "1px solid var(--color-border)",
        fontSize: "13px",
      }}
    >
      <span style={{ fontWeight: 500 }}>{label}</span>
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>{children}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div
      style={{
        border: "1px solid var(--color-border)",
        borderRadius: "10px",
        padding: "16px",
        backgroundColor: "var(--color-card)",
        marginBottom: "16px",
      }}
    >
      <div style={{ fontWeight: 600, fontSize: "14px", marginBottom: "12px" }}>▼ {title}</div>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const doctorReport = useStore((s) => s.doctorReport);
  const logs = useStore((s) => s.logs);
  const [dnsStatus, setDnsStatus] = useState("");
  const [licenseInfo, setLicenseInfo] = useState("");

  useEffect(() => {
    api.dnsStatus().then(setDnsStatus).catch(() => setDnsStatus("Not configured"));
    api.licenseStatus().then((l) => setLicenseInfo(l.tier)).catch(() => setLicenseInfo("free"));
  }, []);

  return (
    <div style={{ maxWidth: "700px" }}>
      <h1 style={{ fontSize: "20px", fontWeight: 700, margin: "0 0 24px" }}>Settings</h1>

      <Section title="System">
        <SettingRow label="OS">
          <span style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>
            {doctorReport?.os ?? "Unknown"} ({doctorReport?.arch ?? "?"})
          </span>
        </SettingRow>
        <SettingRow label="RAM">
          <span style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>
            {doctorReport?.ram_free_gb ?? "?"}GB free / {doctorReport?.ram_total_gb ?? "?"}GB total
          </span>
        </SettingRow>
        <SettingRow label="Disk (free)">
          <span style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>
            {doctorReport?.disk_free ?? "?"}
          </span>
        </SettingRow>
        <SettingRow label="Podman machine">
          <span
            style={{
              fontSize: "13px",
              color: doctorReport?.podman_machine === "running" ? "var(--color-success)" : "var(--color-warning)",
              fontWeight: 500,
            }}
          >
            {doctorReport?.podman_machine ?? "unknown"}
          </span>
        </SettingRow>
        <SettingRow label="Dependencies">
          <span style={{ fontSize: "13px", color: doctorReport?.missing_deps?.length ? "var(--color-error)" : "var(--color-success)", fontWeight: 500 }}>
            {doctorReport?.missing_deps?.length ? `Missing: ${doctorReport.missing_deps}` : "All installed"}
          </span>
        </SettingRow>
      </Section>

      <Section title="Ports">
        {[
          ["Apache", "8080"],
          ["Nginx", "8081"],
          ["MySQL", "3307"],
          ["MariaDB", "3308"],
          ["MongoDB", "27018"],
          ["Redis", "6380"],
          ["phpMyAdmin", "8082"],
          ["Mailpit UI", "8025"],
          ["Mailpit SMTP", "1025"],
        ].map(([service, port]) => (
          <SettingRow key={service} label={service}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <input
                type="text"
                defaultValue={port}
                style={{
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid var(--color-border)",
                  background: "transparent",
                  color: "var(--color-text)",
                  fontSize: "12px",
                  width: "80px",
                  textAlign: "center",
                }}
              />
              {doctorReport?.port_conflicts?.includes(parseInt(port)) ? (
                <span style={{ fontSize: "11px", color: "var(--color-error)" }}>● Conflict</span>
              ) : (
                <span style={{ fontSize: "11px", color: "var(--color-success)" }}>● Free</span>
              )}
            </div>
          </SettingRow>
        ))}
        <div style={{ marginTop: "8px", display: "flex", gap: "8px" }}>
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
            style={{
              padding: "6px 14px",
              borderRadius: "6px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              cursor: "pointer",
              fontSize: "12px",
              color: "var(--color-text)",
            }}
          >
            Check Ports
          </button>
        </div>
      </Section>

      <Section title="DNS">
        <SettingRow label="Status">
          <span style={{ fontSize: "13px", color: dnsStatus.includes("running") ? "var(--color-success)" : "var(--color-text-secondary)" }}>
            {dnsStatus}
          </span>
        </SettingRow>
        <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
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
            style={{
              padding: "6px 14px",
              borderRadius: "6px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              cursor: "pointer",
              fontSize: "12px",
            }}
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
            style={{
              padding: "6px 14px",
              borderRadius: "6px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              cursor: "pointer",
              fontSize: "12px",
            }}
          >
            Remove DNS
          </button>
        </div>
      </Section>

      <Section title="License">
        <SettingRow label="Status">
          <span
            style={{
              fontSize: "13px",
              color: licenseInfo === "pro" ? "var(--color-success)" : "var(--color-text-secondary)",
              fontWeight: 500,
            }}
          >
            {licenseInfo === "pro" ? "● Pro" : "○ Free — 1 project limit"}
          </span>
        </SettingRow>
        <SettingRow label="License key">
          <input
            type="text"
            placeholder="DEVS-XXXX-XXXX-XXXX"
            style={{
              padding: "6px 10px",
              borderRadius: "6px",
              border: "1px solid var(--color-border)",
              background: "transparent",
              color: "var(--color-text)",
              fontSize: "12px",
              width: "200px",
              fontFamily: "monospace",
            }}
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
          style={{
            marginTop: "8px",
            padding: "6px 14px",
            borderRadius: "6px",
            border: "1px solid var(--color-border)",
            background: "transparent",
            cursor: "pointer",
            fontSize: "12px",
          }}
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
          style={{
            padding: "10px 20px",
            borderRadius: "8px",
            border: "1px solid var(--color-error)",
            background: "transparent",
            color: "var(--color-error)",
            cursor: "pointer",
            fontSize: "13px",
          }}
        >
          Uninstall Devstack
        </button>
      </Section>
    </div>
  );
}
