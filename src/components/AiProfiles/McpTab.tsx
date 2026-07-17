import type { McpConfigEntry } from "@/lib/types";
import Icon from "@/components/Common/Icon";

interface McpForm {
  key: string;
  type: "local" | "remote";
  command: string;
  url: string;
  enabled: boolean;
  envKey: string;
  envValue: string;
  envEntries: [string, string][];
}

interface Props {
  mcpServers: Record<string, McpConfigEntry>;
  mcpForm: McpForm | null;
  editingKey: string | null;
  onStartAdd: () => void;
  onStartEdit: (key: string) => void;
  onDelete: (key: string) => void;
  onFormChange: (f: McpForm | null) => void;
  onSave: () => void;
  onCancel: () => void;
  addEnvEntry: () => void;
  removeEnvEntry: (idx: number) => void;
}

export default function McpTab({
  mcpServers,
  mcpForm,
  editingKey,
  onStartAdd,
  onStartEdit,
  onDelete,
  onFormChange,
  onSave,
  onCancel,
  addEnvEntry,
  removeEnvEntry,
}: Props) {
  const entries = Object.entries(mcpServers);

  if (mcpForm) {
    return (
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">{editingKey ? "Edit MCP Server" : "Add MCP Server"}</h3>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Name</label>
            <input className="input w-full mt-0.5 text-xs" value={mcpForm.key} onChange={(e) => onFormChange({ ...mcpForm, key: e.target.value })} placeholder="my-server" />
          </div>
          <div>
            <label className="label">Type</label>
            <select className="select w-full mt-0.5 text-xs" value={mcpForm.type} onChange={(e) => onFormChange({ ...mcpForm, type: e.target.value as "local" | "remote" })}>
              <option value="local">Local</option>
              <option value="remote">Remote</option>
            </select>
          </div>
        </div>

        {mcpForm.type === "local" ? (
          <div>
            <label className="label">Command</label>
            <input className="input w-full mt-0.5 text-xs font-mono" value={mcpForm.command} onChange={(e) => onFormChange({ ...mcpForm, command: e.target.value })} placeholder="npx -y @playwright/mcp@latest" />
            <p className="text-[10px] text-text-secondary mt-0.5">Pisahkan dengan spasi. Contoh: npx -y package-name</p>
          </div>
        ) : (
          <div>
            <label className="label">URL</label>
            <input className="input w-full mt-0.5 text-xs font-mono" value={mcpForm.url} onChange={(e) => onFormChange({ ...mcpForm, url: e.target.value })} placeholder="https://mcp.example.com/mcp" />
          </div>
        )}

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" className="accent-primary" checked={mcpForm.enabled} onChange={(e) => onFormChange({ ...mcpForm, enabled: e.target.checked })} />
            Enabled
          </label>
        </div>

        {mcpForm.type === "local" && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="label">Environment Variables</label>
            </div>
            {mcpForm.envEntries.length > 0 && (
              <div className="space-y-1 mb-2">
                {mcpForm.envEntries.map(([k, v], i) => (
                  <div key={i} className="flex items-center gap-1.5 text-xs">
                    <span className="font-mono flex-1 truncate bg-hover rounded px-1.5 py-1">{k}={v}</span>
                    <button onClick={() => removeEnvEntry(i)} className="p-1 text-text-secondary hover:text-error cursor-pointer"><Icon name="x" size={12} /></button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-1.5">
              <input className="input flex-1 text-xs" value={mcpForm.envKey} onChange={(e) => onFormChange({ ...mcpForm, envKey: e.target.value })} placeholder="VAR_NAME" />
              <input className="input flex-1 text-xs" value={mcpForm.envValue} onChange={(e) => onFormChange({ ...mcpForm, envValue: e.target.value })} placeholder="value" />
              <button className="btn" onClick={addEnvEntry}>Add</button>
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <button className="btn btn-primary" onClick={onSave} disabled={!mcpForm.key.trim()}>Save MCP Server</button>
          <button className="btn" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-text-secondary">{entries.length} server(s)</span>
        <button className="btn btn-primary" onClick={onStartAdd}>+ Add MCP Server</button>
      </div>
      {entries.length === 0 ? (
        <div className="empty-state py-8 text-xs">Belum ada MCP server. Tambahkan server baru.</div>
      ) : (
        <div className="space-y-2">
          {entries.map(([key, m]) => (
            <div key={key} className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{key}</span>
                  <span className={`badge ${m.type === "local" ? "badge-muted" : "badge-primary"}`}>{m.type}</span>
                  <span className={`badge ${m.enabled ? "badge-success" : "badge-error"}`}>{m.enabled ? "Enabled" : "Disabled"}</span>
                </div>
                <div className="text-[11px] text-text-secondary mt-0.5 truncate font-mono">
                  {m.type === "local" ? m.command?.join(" ") : m.url}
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
