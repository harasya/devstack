import { useState, useEffect, useCallback, useRef } from "react";
import * as api from "@/lib/api";
import type { AiProfile, ModelInfo } from "@/lib/types";
import { PROVIDER_OPTIONS } from "@/lib/types";
import { getModelPrice, modelContextLabel } from "@/lib/pricing";
import Icon from "@/components/Common/Icon";
import OpenCodeConfigModal from "@/components/AiProfiles/OpenCodeConfigModal";
import { toastSuccess, toastError } from "@/lib/toast";

function generateId(): string {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const PROVIDER_COLORS: Record<string, string> = {
  anthropic: "#d97706",
  openai: "#16a34a",
  google: "#2563eb",
  deepseek: "#9333ea",
  groq: "#dc2626",
  together: "#0d9488",
  "opencode-go": "#6366f1",
  custom: "#78716c",
};

function providerColor(provider: string): string {
  return PROVIDER_COLORS[provider] ?? "#78716c";
}

function timeAgo(ts: number | undefined): string {
  if (!ts) return "";
  const sec = Math.floor((Date.now() / 1000 - ts));
  if (sec < 60) return "baru";
  if (sec < 3600) return `${Math.floor(sec / 60)}m`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}j`;
  return `${Math.floor(sec / 86400)}h`;
}

/** Render price badge for a model ID */
function ModelPriceBadge({ modelId }: { modelId: string }) {
  const price = getModelPrice(modelId);
  if (!price) return null;
  return (
    <span className="text-[10px] text-text-secondary ml-1">
      ${price.inputPrice.toFixed(2)}/${price.outputPrice.toFixed(2)} • {modelContextLabel(price.contextWindow)}
    </span>
  );
}

export default function AiProfilesPage() {
  const [profiles, setProfiles] = useState<AiProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingProfile, setEditingProfile] = useState<AiProfile | null>(null);
  // scan removed
  const [launchMsg, setLaunchMsg] = useState<string | null>(null);
  const [showApiKey, setShowApiKey] = useState(false);
  const [showConfig, setShowConfig] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = await api.importAllFromOpencode();
      setProfiles(p);
      toastSuccess(`${p.length} profile dimuat`);
    } catch (e) {
      toastError("Gagal memuat profile", String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Auto-import dari opencode jika profile masih kosong (hanya sekali)
  const autoImportRef = useRef(false);
  useEffect(() => {
    if (!loading && profiles.length === 0 && !autoImportRef.current) {
      autoImportRef.current = true;
      handleImportAll();
    }
  }, [loading, profiles.length]);

  const selected = profiles.find((p) => p.id === selectedId) ?? null;
  const filtered = profiles.filter((p) =>
    !search || p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.model_name || "").toLowerCase().includes(search.toLowerCase()) ||
    p.provider?.toLowerCase().includes(search.toLowerCase()) ||
    (p.models || []).some(m => m.toLowerCase().includes(search.toLowerCase()))
  );

  const handleSave = async (profile: AiProfile) => {
    if (editingProfile) {
      await api.updateProfile({ ...profile, id: editingProfile.id });
    } else {
      await api.addProfile({ ...profile, id: generateId() });
    }
    setShowForm(false);
    setEditingProfile(null);
    await load();
  };

  const handleDelete = async (id: string) => {
    await api.deleteProfile(id);
    if (selectedId === id) setSelectedId(null);
    await load();
  };

  const handleLaunch = async (profile: AiProfile) => {
    try {
      const msg = await api.launchOpencode(profile);
      setLaunchMsg(msg);
      setTimeout(() => setLaunchMsg(null), 3000);
    } catch (e) {
      setLaunchMsg(`Error: ${e}`);
      setTimeout(() => setLaunchMsg(null), 5000);
    }
  };

  const handleImportAll = async () => {
    try {
      const updated = await api.importAllFromOpencode();
      setProfiles(updated);
    } catch (e) {
      console.error("Import all failed:", e);
    }
  };

  return (
    <div className="flex h-full gap-4">
      <div className="w-[260px] flex-shrink-0 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h1 className="page-title">AI Profiles</h1>
        </div>
        <input
          type="text"
          className="input w-full text-xs"
          placeholder="Cari profile..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={() => { setEditingProfile(null); setShowForm(true); }}>+ Baru</button>
          <button className="btn btn-ghost px-2" onClick={() => setShowConfig(true)} title="OpenCode Config"><Icon name="code" size={16} /></button>
          <button className="btn btn-ghost px-2" onClick={handleImportAll} title="Import Semua dari opencode"><Icon name="download" size={16} /></button>
          <button className="btn btn-ghost px-2" onClick={load} title="Refresh profiles"><Icon name="refreshCw" size={16} /></button>
        </div>
        <div className="flex-1 overflow-y-auto space-y-1">
          {loading ? (
            <div className="loading-state">Memuat...</div>
          ) : filtered.length === 0 ? (
            <div className="empty-state text-xs">Belum ada profile</div>
          ) : filtered.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedId(p.id)}
              className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                selectedId === p.id ? "bg-primary/10 text-primary font-semibold" : "hover:bg-hover text-text-secondary"
              }`}
            >
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: providerColor(p.provider) }} />
              <div className="flex-1 min-w-0">
                <div className="truncate font-medium">{p.name}</div>
                <div className="truncate opacity-65">{p.model_name || (p.models?.[0]?.split("/").pop()) || ""}</div>
              </div>
              {p.last_used && <span className="text-[10px] opacity-50 flex-shrink-0">{timeAgo(p.last_used)}</span>}
            </button>
          ))}
        </div>
        <div className="text-[10px] text-text-secondary">{profiles.length} profile</div>
      </div>

      <div className="flex-1 min-w-0 overflow-y-auto">
        {!selected ? (
          <div className="empty-state h-full">
            <Icon name="bot" size={32} />
            <p>Pilih atau buat profile untuk memulai</p>
          </div>
        ) : (
          <div className="max-w-[600px] space-y-4">
            <div className="card p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: providerColor(selected.provider) }} />
                  <div>
                    <h2 className="section-title">{selected.name}</h2>
                    <span className="text-[11px] text-text-secondary">{selected.provider}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="btn" onClick={() => { setEditingProfile(selected); setShowForm(true); }}>Edit</button>
                  <button className="btn btn-danger" onClick={() => handleDelete(selected.id)}>Hapus</button>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-border py-2">
                  <span className="text-text-secondary">API Key</span>
                  <button onClick={() => setShowApiKey(!showApiKey)} className="font-mono text-primary cursor-pointer">
                    {showApiKey ? selected.api_key : selected.api_key.slice(0, 12) + "••••••"}
                  </button>
                </div>
                <div className="border-b border-border py-2">
                  <div className="flex items-start justify-between">
                    <span className="text-text-secondary mt-0.5">Models</span>
                    <div className="flex-1 max-w-[280px]">
                      {selected.models && selected.models.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-1.5">
                          {selected.models.map((m) => {
                            const price = getModelPrice(m);
                            return (
                              <span key={m} className="inline-flex items-center gap-1 badge badge-primary text-[10px]">
                                {m}
                                {price && <span className="text-[9px] opacity-60">${price.inputPrice.toFixed(2)}/{price.outputPrice.toFixed(2)}</span>}
                                <button className="cursor-pointer hover:text-error" onClick={async () => {
                                  const updated = selected.models!.filter((x) => x !== m);
                                  const newModelId = updated[0] || "";
                                  try {
                                    await api.updateProfile({
                                      ...selected,
                                      model_id: newModelId,
                                      model_name: newModelId.split("/").pop() || newModelId,
                                      models: updated.length > 0 ? updated : undefined,
                                    });
                                    await load();
                                  } catch {}
                                }}>
                                  <Icon name="x" size={10} />
                                </button>
                              </span>
                            );
                          })}
                        </div>
                      )}
                      {(!selected.models || selected.models.length === 0) && (
                        <div className="text-[11px] text-text-secondary mb-1.5">
                          {selected.model_id || "(default)"}
                          {selected.model_id && <ModelPriceBadge modelId={selected.model_id} />}
                        </div>
                      )}
                      <ModelAddInput
                        provider={selected.provider}
                        onAdd={async (fullModelId) => {
                          const updated = [...(selected.models ?? []), fullModelId];
                          await api.updateProfile({
                            ...selected,
                            model_id: fullModelId,
                            model_name: fullModelId.split("/").pop() || fullModelId,
                            models: updated,
                          });
                          await load();
                        }}
                      />
                    </div>
                  </div>
                </div>
                {selected.project_path && (
                  <div className="flex items-center justify-between border-b border-border py-2">
                    <span className="text-text-secondary">Project</span>
                    <span className="font-mono text-[11px]">{selected.project_path}</span>
                  </div>
                )}
                {selected.notes && (
                  <div className="border-b border-border py-2">
                    <span className="text-text-secondary block mb-1">Catatan</span>
                    <p className="text-text">{selected.notes}</p>
                  </div>
                )}
                <div className="flex items-center justify-between py-2">
                  <span className="text-text-secondary">Dibuat</span>
                  <span>{new Date(selected.created_at).toLocaleDateString()}</span>
                </div>
              </div>

              <button className="btn btn-primary w-full mt-4" onClick={() => handleLaunch(selected)}>
                Launch OpenCode
              </button>
              {launchMsg && (
                <div className="mt-2 rounded-md bg-primary/10 px-3 py-2 text-xs text-primary text-center">
                  {launchMsg}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {showForm && (
        <ProfileForm
          profile={editingProfile}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditingProfile(null); }}
        />
      )}
      <OpenCodeConfigModal
        isOpen={showConfig}
        onClose={() => setShowConfig(false)}
      />
    </div>
  );
}

function ProfileForm({ profile, onSave, onClose }: {
  profile: AiProfile | null;
  onSave: (p: AiProfile) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(profile?.name ?? "");
  const [provider, setProvider] = useState(profile?.provider ?? "opencode-go");
  const [apiKey, setApiKey] = useState(profile?.api_key ?? "");
  const initialModels = profile?.models ?? (profile?.model_id ? [profile.model_id] : []);
  const [modelList, setModelList] = useState<string[]>(initialModels);
  const [projectPath, setProjectPath] = useState(profile?.project_path ?? "");
  const [notes, setNotes] = useState(profile?.notes ?? "");
  const [customName, setCustomName] = useState(profile?.custom_provider_name ?? "");
  const [customEnv, setCustomEnv] = useState(profile?.custom_env_var_name ?? "");
  const [allModels, setAllModels] = useState<ModelInfo[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);

  // Load model catalog from opencode
  useEffect(() => {
    setModelsLoading(true);
    api.fetchModels()
      .then(setAllModels)
      .catch(() => {}) // silent fail — fallback ke manual input
      .finally(() => setModelsLoading(false));
  }, []);

  const addModel = (m: string) => {
    if (!m || modelList.includes(m)) return;
    setModelList([...modelList, m]);
  };

  const removeModel = (m: string) => {
    setModelList(modelList.filter((x) => x !== m));
  };

  const handleSubmit = () => {
    const primaryModel = modelList[0] || "";
    onSave({
      id: profile?.id ?? "",
      name,
      provider,
      api_key: apiKey,
      model_id: primaryModel,
      model_name: primaryModel.split("/").pop() || primaryModel || "Unknown",
      project_path: projectPath || undefined,
      notes: notes || undefined,
      custom_provider_name: provider === "custom" ? customName : undefined,
      custom_env_var_name: provider === "custom" ? customEnv : undefined,
      created_at: profile?.created_at ?? Date.now(),
      models: modelList.length > 0 ? modelList : undefined,
    });
  };

  // Filter models for selected provider
  const filteredModels = allModels.filter(
    (m) => m.provider_id === provider && m.status === "available"
  );

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal w-[560px] max-w-[90vw] p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">{profile ? "Edit Profile" : "Profile Baru"}</h2>
          <button onClick={onClose} className="text-text-secondary hover:text-text cursor-pointer"><Icon name="x" size={18} /></button>
        </div>
        <div className="space-y-3 text-sm max-h-[60vh] overflow-y-auto pr-1">
          <div>
            <label className="label">Nama Profile</label>
            <input className="input w-full" value={name} onChange={(e) => setName(e.target.value)} placeholder="My Profile" />
          </div>
          <div>
            <label className="label">Provider</label>
            <select className="select w-full" value={provider} onChange={(e) => setProvider(e.target.value)}>
              {PROVIDER_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          {provider === "custom" && (
            <>
              <div>
                <label className="label">Nama Provider (custom)</label>
                <input className="input w-full" value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="kimi-for-coding" />
              </div>
              <div>
                <label className="label">Nama Environment Variable</label>
                <input className="input w-full" value={customEnv} onChange={(e) => setCustomEnv(e.target.value)} placeholder="KIMI_API_KEY" />
              </div>
            </>
          )}
          <div>
            <label className="label">API Key</label>
            <input className="input w-full" type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="sk-..." />
          </div>
          <div>
            <label className="label">Models</label>
            {modelList.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-1.5">
                {modelList.map((m) => {
                  const price = getModelPrice(m);
                  return (
                    <span key={m} className="inline-flex items-center gap-1 badge badge-primary text-[10px]">
                      {m}
                      {price && <span className="text-[9px] opacity-60">${price.inputPrice.toFixed(2)}/{price.outputPrice.toFixed(2)}</span>}
                      <button className="cursor-pointer hover:text-error" onClick={() => removeModel(m)}>
                        <Icon name="x" size={10} />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
            {modelsLoading ? (
              <div className="text-[11px] text-text-secondary py-1">Memuat model...</div>
            ) : filteredModels.length > 0 ? (
              <div className="flex flex-wrap gap-1 mb-1.5 max-h-[120px] overflow-y-auto">
                {filteredModels.map((m) => {
                  const fullId = `${m.provider_id}/${m.id}`;
                  const isSelected = modelList.includes(fullId);
                  const price = getModelPrice(fullId);
                  return (
                    <button
                      key={m.id}
                      onClick={() => isSelected ? removeModel(fullId) : addModel(fullId)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] border transition-colors ${
                        isSelected
                          ? "bg-primary/20 border-primary text-primary"
                          : "border-border text-text-secondary hover:border-primary hover:text-text"
                      }`}
                    >
                      {m.name || m.id}
                      {price && <span className="opacity-50">${price.inputPrice.toFixed(2)}</span>}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-[11px] text-text-secondary mb-1">
                {allModels.length > 0 ? `Tidak ada model tersedia untuk ${provider}` : "Jalankan `opencode models` untuk melihat daftar model"}
              </div>
            )}
            <ModelAddInput
              provider={provider}
              onAdd={async (fullId) => { addModel(fullId); }}
            />
          </div>
          <div>
            <label className="label">Project Path (opsional)</label>
            <input className="input w-full" value={projectPath} onChange={(e) => setProjectPath(e.target.value)} placeholder="/Users/.../project" />
          </div>
          <div>
            <label className="label">Catatan (opsional)</label>
            <input className="input w-full" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Deskripsi singkat" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <button className="btn" onClick={onClose}>Batal</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={!name || !apiKey}>
            {profile ? "Simpan" : "Buat Profile"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Inline input untuk nambah model baru */
function ModelAddInput({ provider, onAdd }: { provider: string; onAdd: (fullId: string) => Promise<void> }) {
  const [val, setVal] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const v = val.trim();
    if (!v || busy) return;
    setBusy(true);
    const fullId = v.includes("/") ? v : `${provider || "custom"}/${v}`;
    await onAdd(fullId);
    setVal("");
    setBusy(false);
  };

  return (
    <div className="flex gap-1">
      <input
        className="input text-[11px] flex-1 min-w-0"
        placeholder="+ add model"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } }}
      />
      <button className="btn btn-ghost px-1.5 text-[11px]" disabled={busy || !val.trim()} onClick={submit}>
        Add
      </button>
    </div>
  );
}
