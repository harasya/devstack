import type { ProviderConfig, AuthEntry } from "@/lib/types";
import Icon from "@/components/Common/Icon";

interface ProviderForm {
  key: string;
  name: string;
  npm: string;
  baseURL: string;
  models: string[];
  apiKey: string;
}

interface Props {
  providers: Record<string, ProviderConfig>;
  auth: Record<string, AuthEntry>;
  providerForm: ProviderForm | null;
  editingKey: string | null;
  onStartAdd: () => void;
  onStartEdit: (key: string) => void;
  onDelete: (key: string) => void;
  onFormChange: (f: ProviderForm | null) => void;
  onSave: () => void;
  onCancel: () => void;
  addModelField: () => void;
  updateModel: (idx: number, val: string) => void;
  removeModel: (idx: number) => void;
}

export default function ProvidersTab({
  providers,
  auth,
  providerForm,
  editingKey,
  onStartAdd,
  onStartEdit,
  onDelete,
  onFormChange,
  onSave,
  onCancel,
  addModelField,
  updateModel,
  removeModel,
}: Props) {
  const entries = Object.entries(providers);

  if (providerForm) {
    return (
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">{editingKey ? "Edit Provider" : "Add Provider"}</h3>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Key Name</label>
            <input className="input w-full mt-0.5 text-xs" value={providerForm.key} onChange={(e) => onFormChange({ ...providerForm, key: e.target.value })} placeholder="deepseek" />
          </div>
          <div>
            <label className="label">Display Name</label>
            <input className="input w-full mt-0.5 text-xs" value={providerForm.name} onChange={(e) => onFormChange({ ...providerForm, name: e.target.value })} placeholder="DeepSeek" />
          </div>
          <div>
            <label className="label">NPM Package (optional)</label>
            <input className="input w-full mt-0.5 text-xs" value={providerForm.npm} onChange={(e) => onFormChange({ ...providerForm, npm: e.target.value })} placeholder="@ai-sdk/openai-compatible" />
          </div>
          <div>
            <label className="label">Base URL (optional)</label>
            <input className="input w-full mt-0.5 text-xs" value={providerForm.baseURL} onChange={(e) => onFormChange({ ...providerForm, baseURL: e.target.value })} placeholder="https://api.example.com/v1" />
          </div>
        </div>

        <div>
          <label className="label flex items-center gap-1">
            API Key
            <span className="text-[10px] text-warning">(disimpan di auth.json)</span>
          </label>
          <input className="input w-full mt-0.5 text-xs font-mono" type="password" value={providerForm.apiKey} onChange={(e) => onFormChange({ ...providerForm, apiKey: e.target.value })} placeholder="sk-..." />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="label">Models</label>
            <button onClick={addModelField} className="text-xs text-primary cursor-pointer hover:underline">+ Add Model</button>
          </div>
          <div className="space-y-1.5">
            {providerForm.models.map((m, i) => (
              <div key={i} className="flex gap-1.5">
                <input className="input flex-1 text-xs" value={m} onChange={(e) => updateModel(i, e.target.value)} placeholder="deepseek-chat" />
                <button onClick={() => removeModel(i)} className="p-1.5 text-text-secondary hover:text-error cursor-pointer"><Icon name="x" size={14} /></button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <button className="btn btn-primary" onClick={onSave} disabled={!providerForm.key.trim()}>Save Provider</button>
          <button className="btn" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-text-secondary">{entries.length} provider(s)</span>
        <button className="btn btn-primary" onClick={onStartAdd}>+ Add Provider</button>
      </div>
      {entries.length === 0 ? (
        <div className="empty-state py-8 text-xs">Belum ada provider. Tambahkan provider baru.</div>
      ) : (
        <div className="space-y-2">
          {entries.map(([key, p]) => (
            <div key={key} className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{key}</span>
                  {p.name && <span className="text-xs text-text-secondary">— {p.name}</span>}
                </div>
                <div className="flex items-center gap-3 mt-0.5">
                  {p.models && <span className="text-[11px] text-text-secondary">{Object.keys(p.models).length} model(s)</span>}
                  {auth[key] && <span className="text-[11px] text-success">✓ API Key</span>}
                  {!auth[key] && <span className="text-[11px] text-warning">⚠ No API Key</span>}
                </div>
              </div>
              <div className="flex gap-1.5 ml-3">
                <button className="btn btn-ghost p-1.5" onClick={() => onStartEdit(key)} title="Edit"><Icon name="settings" size={14} /></button>
                <button className="btn btn-ghost p-1.5 text-error" onClick={() => onDelete(key)} title="Delete"><Icon name="trash2" size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
