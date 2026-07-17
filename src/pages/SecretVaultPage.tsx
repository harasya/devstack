import { useState, useEffect, useCallback } from "react";
import * as api from "@/lib/api";
import type { VaultEntry as VaultEntryType } from "@/lib/types";
import { VAULT_CATEGORIES } from "@/lib/types";
import Icon from "@/components/Common/Icon";

function generateId(): string {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function catIcon(cat: string): string {
  return VAULT_CATEGORIES.find((c) => c.value === cat)?.icon ?? "file";
}

function catLabel(cat: string): string {
  return VAULT_CATEGORIES.find((c) => c.value === cat)?.label ?? cat;
}

export default function SecretVaultPage() {
  const [locked, setLocked] = useState(true);
  const [password, setPassword] = useState("");
  const [unlockError, setUnlockError] = useState("");
  const [entries, setEntries] = useState<VaultEntryType[]>([]);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<VaultEntryType | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [filterCat, setFilterCat] = useState<string>("all");

  const loadEntries = useCallback(async () => {
    try {
      const e = await api.vaultListEntries();
      setEntries(e);
    } catch {}
  }, []);

  useEffect(() => {
    if (!locked) loadEntries();
  }, [locked, loadEntries]);

  const handleUnlock = async () => {
    setUnlockError("");
    try {
      await api.vaultUnlock(password);
      setLocked(false);
      setPassword("");
    } catch (e) {
      setUnlockError(String(e));
    }
  };

  const handleLock = async () => {
    await api.vaultLock();
    setLocked(true);
    setEntries([]);
    setSelectedId(null);
  };

  const handleSave = async (entry: VaultEntryType) => {
    await api.vaultSaveEntry(entry);
    setShowForm(false);
    setEditing(null);
    await loadEntries();
  };

  const handleDelete = async (id: string) => {
    await api.vaultDeleteEntry(id);
    if (selectedId === id) setSelectedId(null);
    await loadEntries();
  };

  const handleExport = async () => {
    try {
      const path = await api.vaultExport();
      setStatusMsg(`Diexport ke ${path}`);
      setTimeout(() => setStatusMsg(null), 4000);
    } catch (e) {
      setStatusMsg(`Gagal: ${e}`);
      setTimeout(() => setStatusMsg(null), 4000);
    }
  };

  const selected = entries.find((e) => e.id === selectedId) ?? null;

  const filtered = entries.filter((e) => {
    if (filterCat !== "all" && e.category !== filterCat) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return e.title.toLowerCase().includes(q) || (e.notes ?? "").toLowerCase().includes(q) || (e.username ?? "").toLowerCase().includes(q);
  });

  if (locked) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="card w-[380px] p-8">
          <div className="text-center mb-6">
            <div className="mb-2"><Icon name="lockKeyhole" size={36} /></div>
            <h1 className="page-title">Secret Vault</h1>
            <p className="page-subtitle">Masukkan master password untuk membuka vault</p>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); handleUnlock(); }} className="space-y-3">
            <input
              type="password"
              className="input w-full text-center"
              placeholder="Master password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
            {unlockError && <div className="text-xs text-error text-center">{unlockError}</div>}
            <button type="submit" className="btn btn-primary w-full" disabled={!password}>Buka Vault</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full gap-4">
      <div className="w-[260px] flex-shrink-0 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h1 className="page-title">Secret Vault</h1>
          <button className="btn btn-ghost text-[11px]" onClick={handleLock}>Kunci</button>
        </div>

        <select className="select w-full text-xs" value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
          <option value="all">Semua kategori</option>
              {VAULT_CATEGORIES.map((c) => <option key={c.value} value={c.value}><Icon name={c.icon as any} size={14} /> {c.label}</option>)}
        </select>

        <input
          type="text"
          className="input w-full text-xs"
          placeholder="Cari..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <button className="btn btn-primary w-full" onClick={() => { setEditing(null); setShowForm(true); }}>+ Tambah</button>

        <div className="flex gap-2">
          <button className="btn flex-1 text-[11px]" onClick={handleExport}>Export</button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1">
          {filtered.length === 0 ? (
            <div className="empty-state text-xs">Belum ada entry</div>
          ) : filtered.map((e) => (
            <button
              key={e.id}
              onClick={() => setSelectedId(e.id)}
              className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                selectedId === e.id ? "bg-primary/10 text-primary font-semibold" : "hover:bg-hover text-text-secondary"
              }`}
            >
              <span className="flex-shrink-0"><Icon name={catIcon(e.category) as any} size={16} /></span>
              <div className="flex-1 min-w-0">
                <div className="truncate font-medium text-text">{e.title}</div>
                {e.username && <div className="truncate opacity-65">{e.username}</div>}
              </div>
            </button>
          ))}
        </div>

        <div className="text-[10px] text-text-secondary">{entries.length} entry</div>
      </div>

      <div className="flex-1 min-w-0 overflow-y-auto">
        {!selected ? (
          <div className="empty-state h-full">
            <div className="mb-2"><Icon name="lockKeyhole" size={28} /></div>
            <p>Pilih atau tambah entry</p>
          </div>
        ) : (
          <div className="max-w-[600px] space-y-4">
            <div className="card p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span><Icon name={catIcon(selected.category) as any} size={24} /></span>
                  <div>
                    <h2 className="section-title">{selected.title}</h2>
                    <span className="text-[11px] text-text-secondary">{catLabel(selected.category)}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="btn" onClick={() => { setEditing(selected); setShowForm(true); }}>Edit</button>
                  <button className="btn btn-danger" onClick={() => handleDelete(selected.id)}>Hapus</button>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <ValueRow label="Value" value={selected.value} secret />
                {selected.username && <InfoRow label="Username" value={selected.username} />}
                {selected.notes && <div className="border-b border-border py-2">
                  <span className="text-text-secondary block mb-1">Catatan</span>
                  <p className="text-text whitespace-pre-wrap">{selected.notes}</p>
                </div>}
                {selected.tags.length > 0 && (
                  <div className="border-b border-border py-2">
                    <span className="text-text-secondary block mb-1">Tags</span>
                    <div className="flex gap-1 flex-wrap">
                      {selected.tags.map((t) => <span key={t} className="badge badge-muted text-[10px]">{t}</span>)}
                    </div>
                  </div>
                )}
                <InfoRow label="Dibuat" value={new Date(selected.created_at * 1000).toLocaleString()} />
                <InfoRow label="Diupdate" value={new Date(selected.updated_at * 1000).toLocaleString()} />
              </div>
            </div>
          </div>
        )}
      </div>

      {statusMsg && (
        <div className="fixed bottom-4 right-4 rounded-lg bg-card border border-border px-4 py-2 text-xs shadow-elevated z-50">
          {statusMsg}
        </div>
      )}

      {showForm && (
        <VaultEntryForm
          entry={editing}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditing(null); }}
        />
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border py-2">
      <span className="text-text-secondary">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function ValueRow({ label, value, secret }: { label: string; value: string; secret?: boolean }) {
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="flex items-center justify-between border-b border-border py-2">
      <span className="text-text-secondary">{label}</span>
      <div className="flex items-center gap-2">
        <span className="font-mono text-[11px] max-w-[300px] truncate">
          {secret && !visible ? "••••••••••••••••" : value}
        </span>
        {secret && (
          <button onClick={() => setVisible(!visible)} className="text-[11px] text-primary cursor-pointer">
            {visible ? "sembunyi" : "lihat"}
          </button>
        )}
        <button onClick={handleCopy} className="text-[11px] text-primary cursor-pointer">
          {copied ? "✓" : "copy"}
        </button>
      </div>
    </div>
  );
}

function VaultEntryForm({ entry, onSave, onClose }: {
  entry: VaultEntryType | null;
  onSave: (e: VaultEntryType) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(entry?.title ?? "");
  const [category, setCategory] = useState(entry?.category ?? "env_var");
  const [username, setUsername] = useState(entry?.username ?? "");
  const [value, setValue] = useState(entry?.value ?? "");
  const [notes, setNotes] = useState(entry?.notes ?? "");
  const [tagsStr, setTagsStr] = useState(entry?.tags.join(", ") ?? "");

  const handleSubmit = () => {
    const now = Math.floor(Date.now() / 1000);
    onSave({
      id: entry?.id ?? generateId(),
      title,
      category,
      username: username || undefined,
      value,
      notes: notes || undefined,
      tags: tagsStr.split(",").map((t) => t.trim()).filter(Boolean),
      created_at: entry?.created_at ?? now,
      updated_at: now,
    });
  };

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal w-[500px] max-w-[90vw] p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">{entry ? "Edit Entry" : "Entry Baru"}</h2>
          <button onClick={onClose} className="text-text-secondary hover:text-text cursor-pointer"><Icon name="x" size={18} /></button>
        </div>
        <div className="space-y-3 text-sm">
          <div>
            <label className="label">Judul</label>
            <input className="input w-full" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="My SSH Key" />
          </div>
          <div>
            <label className="label">Kategori</label>
            <select className="select w-full" value={category} onChange={(e) => setCategory(e.target.value)}>
          {VAULT_CATEGORIES.map((c) => <option key={c.value} value={c.value}><Icon name={c.icon as any} size={14} /> {c.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Username (opsional)</label>
            <input className="input w-full" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="user@example.com" />
          </div>
          <div>
            <label className="label">Value / Key / Secret</label>
            <textarea
              className="input w-full font-mono text-xs min-h-[80px] resize-y"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Isi key atau secret..."
              rows={3}
            />
          </div>
          <div>
            <label className="label">Tags (pisahkan dengan koma)</label>
            <input className="input w-full" value={tagsStr} onChange={(e) => setTagsStr(e.target.value)} placeholder="produksi, github, personal" />
          </div>
          <div>
            <label className="label">Catatan</label>
            <textarea
              className="input w-full text-xs min-h-[60px] resize-y"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan tambahan..."
              rows={2}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <button className="btn" onClick={onClose}>Batal</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={!title || !value}>
            {entry ? "Simpan" : "Tambah"}
          </button>
        </div>
      </div>
    </div>
  );
}
