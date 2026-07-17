import { useState, useEffect } from "react";
import * as api from "@/lib/api";
import type { OpenCodeData, McpConfigEntry } from "@/lib/types";
import Icon from "@/components/Common/Icon";
import GeneralTab from "@/components/AiProfiles/GeneralTab";
import ProvidersTab from "@/components/AiProfiles/ProvidersTab";
import McpTab from "@/components/AiProfiles/McpTab";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

type Tab = "general" | "providers" | "mcp";

export default function OpenCodeConfigModal({ isOpen, onClose, onSaved }: Props) {
  const [data, setData] = useState<OpenCodeData | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("general");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Provider form state
  const [editingProviderKey, setEditingProviderKey] = useState<string | null>(null);
  const [providerForm, setProviderForm] = useState<{
    key: string; name: string; npm: string; baseURL: string; models: string[]; apiKey: string;
  } | null>(null);

  // MCP form state
  const [editingMcpKey, setEditingMcpKey] = useState<string | null>(null);
  const [mcpForm, setMcpForm] = useState<{
    key: string; type: "local" | "remote"; command: string; url: string;
    enabled: boolean; envKey: string; envValue: string; envEntries: [string, string][];
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    loadData();
  }, [isOpen]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.readOpenCodeData();
      setData(result);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!data) return;
    setSaving(true);
    setError(null);
    try {
      await api.saveOpenCodeData(data);
      onSaved?.();
      onClose();
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  };

  // General settings
  const updateSetting = <K extends keyof OpenCodeData["config"]>(
    key: K, value: OpenCodeData["config"][K],
  ) => {
    if (!data) return;
    setData({ ...data, config: { ...data.config, [key]: value } });
  };

  // Provider CRUD
  const startAddProvider = () => {
    setEditingProviderKey(null);
    setProviderForm({ key: "", name: "", npm: "", baseURL: "", models: [""], apiKey: "" });
  };

  const startEditProvider = (key: string) => {
    const p = data?.config?.provider?.[key];
    if (!p) return;
    const authEntry = data?.auth?.[key];
    setEditingProviderKey(key);
    setProviderForm({
      key,
      name: p.name ?? "",
      npm: p.npm ?? "",
      baseURL: p.options?.baseURL ?? "",
      models: p.models ? Object.keys(p.models) : [""],
      apiKey: authEntry?.key ?? "",
    });
  };

  const saveProvider = () => {
    if (!data || !providerForm) return;
    const { key, name, npm, baseURL, models, apiKey } = providerForm;
    if (!key.trim()) return;

    const newKey = key.trim();
    const config = { ...data.config };
    const providers = { ...(config.provider ?? {}) };

    if (editingProviderKey && editingProviderKey !== newKey) {
      delete providers[editingProviderKey];
    }

    const modelsObj: Record<string, { name: string }> = {};
    models.filter((m) => m.trim()).forEach((m) => {
      modelsObj[m.trim()] = { name: m.trim() };
    });

    providers[newKey] = {
      name: name || undefined,
      npm: npm || undefined,
      options: baseURL ? { baseURL } : undefined,
      models: Object.keys(modelsObj).length > 0 ? modelsObj : undefined,
    };

    config.provider = providers;
    if (Object.keys(config.provider).length === 0) config.provider = undefined;

    const auth = { ...data.auth };
    if (editingProviderKey && editingProviderKey !== newKey) {
      delete auth[editingProviderKey];
    }
    if (apiKey.trim()) {
      auth[newKey] = { type: "api", key: apiKey.trim() };
    } else {
      delete auth[newKey];
    }

    setData({ config, auth: Object.keys(auth).length > 0 ? auth : {} });
    setProviderForm(null);
    setEditingProviderKey(null);
  };

  const deleteProvider = (key: string) => {
    if (!data) return;
    const config = { ...data.config };
    const providers = { ...(config.provider ?? {}) };
    delete providers[key];
    config.provider = Object.keys(providers).length > 0 ? providers : undefined;
    const auth = { ...data.auth };
    delete auth[key];
    setData({ config, auth: Object.keys(auth).length > 0 ? auth : {} });
  };

  const addModelField = () => {
    if (!providerForm) return;
    setProviderForm({ ...providerForm, models: [...providerForm.models, ""] });
  };

  const updateModel = (idx: number, val: string) => {
    if (!providerForm) return;
    const models = [...providerForm.models];
    models[idx] = val;
    setProviderForm({ ...providerForm, models });
  };

  const removeModel = (idx: number) => {
    if (!providerForm) return;
    const models = providerForm.models.filter((_, i) => i !== idx);
    setProviderForm({ ...providerForm, models: models.length === 0 ? [""] : models });
  };

  // MCP CRUD
  const startAddMcp = () => {
    setEditingMcpKey(null);
    setMcpForm({ key: "", type: "local", command: "", url: "", enabled: true, envKey: "", envValue: "", envEntries: [] });
  };

  const startEditMcp = (key: string) => {
    const m = data?.config?.mcp?.[key];
    if (!m) return;
    const envEntries: [string, string][] = m.env ? Object.entries(m.env) : [];
    setEditingMcpKey(key);
    setMcpForm({
      key,
      type: m.type as "local" | "remote",
      command: (m.command ?? []).join(" "),
      url: m.url ?? "",
      enabled: m.enabled ?? true,
      envKey: "",
      envValue: "",
      envEntries,
    });
  };

  const saveMcp = () => {
    if (!data || !mcpForm) return;
    const { key, type, command, url, enabled, envEntries } = mcpForm;
    if (!key.trim()) return;

    const newKey = key.trim();
    const config = { ...data.config };
    const mcpServers = { ...(config.mcp ?? {}) };

    if (editingMcpKey && editingMcpKey !== newKey) {
      delete mcpServers[editingMcpKey];
    }

    const env: Record<string, string> = {};
    envEntries.forEach(([k, v]) => { if (k.trim()) env[k.trim()] = v; });

    const entry: McpConfigEntry = { type, enabled };
    if (type === "local") {
      entry.command = command.trim() ? command.trim().split(/\s+/) : undefined;
      entry.env = Object.keys(env).length > 0 ? env : undefined;
    } else {
      entry.url = url.trim() || undefined;
    }

    mcpServers[newKey] = entry;
    config.mcp = Object.keys(mcpServers).length > 0 ? mcpServers : undefined;

    setData({ ...data, config });
    setMcpForm(null);
    setEditingMcpKey(null);
  };

  const deleteMcp = (key: string) => {
    if (!data) return;
    const config = { ...data.config };
    const mcpServers = { ...(config.mcp ?? {}) };
    delete mcpServers[key];
    config.mcp = Object.keys(mcpServers).length > 0 ? mcpServers : undefined;
    setData({ ...data, config });
  };

  const addEnvEntry = () => {
    if (!mcpForm || !mcpForm.envKey.trim()) return;
    setMcpForm({
      ...mcpForm,
      envEntries: [...mcpForm.envEntries, [mcpForm.envKey.trim(), mcpForm.envValue]],
      envKey: "",
      envValue: "",
    });
  };

  const removeEnvEntry = (idx: number) => {
    if (!mcpForm) return;
    setMcpForm({ ...mcpForm, envEntries: mcpForm.envEntries.filter((_, i) => i !== idx) });
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal w-[700px] max-w-[95vw] max-h-[85vh] flex flex-col p-0">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-border">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Icon name="code" size={20} />
            OpenCode Configuration
          </h2>
          <button onClick={onClose} className="text-text-secondary hover:text-text cursor-pointer">
            <Icon name="x" size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border px-6 pt-2 gap-0">
          {([
            { id: "general" as Tab, label: "General", icon: "settings" as const },
            { id: "providers" as Tab, label: "Providers", icon: "zap" as const },
            { id: "mcp" as Tab, label: "MCP Servers", icon: "server" as const },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-text-secondary hover:text-text"
              }`}
            >
              <Icon name={tab.icon} size={14} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Icon name="loader" size={24} className="animate-spin text-primary" />
              <span className="ml-2 text-sm text-text-secondary">Memuat konfigurasi...</span>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 py-12">
              <Icon name="alertTriangle" size={28} className="text-error" />
              <p className="text-sm text-error">{error}</p>
              <button className="btn" onClick={loadData}>Coba Lagi</button>
            </div>
          ) : !data ? null : activeTab === "general" ? (
            <GeneralTab config={data.config} updateSetting={updateSetting} />
          ) : activeTab === "providers" ? (
            <ProvidersTab
              providers={data.config.provider ?? {}}
              auth={data.auth}
              providerForm={providerForm}
              editingKey={editingProviderKey}
              onStartAdd={startAddProvider}
              onStartEdit={startEditProvider}
              onDelete={deleteProvider}
              onFormChange={setProviderForm}
              onSave={saveProvider}
              onCancel={() => { setProviderForm(null); setEditingProviderKey(null); }}
              addModelField={addModelField}
              updateModel={updateModel}
              removeModel={removeModel}
            />
          ) : (
            <McpTab
              mcpServers={data.config.mcp ?? {}}
              mcpForm={mcpForm}
              editingKey={editingMcpKey}
              onStartAdd={startAddMcp}
              onStartEdit={startEditMcp}
              onDelete={deleteMcp}
              onFormChange={setMcpForm}
              onSave={saveMcp}
              onCancel={() => { setMcpForm(null); setEditingMcpKey(null); }}
              addEnvEntry={addEnvEntry}
              removeEnvEntry={removeEnvEntry}
            />
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-border">
          {error && <span className="text-xs text-error">{error}</span>}
          <div className="flex-1" />
          <div className="flex gap-2">
            <button className="btn" onClick={onClose} disabled={saving}>Cancel</button>
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving || loading || !data}
            >
              {saving ? "Menyimpan..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
