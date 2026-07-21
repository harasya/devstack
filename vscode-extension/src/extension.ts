import * as vscode from "vscode";
import * as path from "path";
import { ProfileStore } from "./profileStore";
import { launchInTerminal } from "./terminalLauncher";
import { scanForConfigs } from "./importManager";
import { StatusBarManager } from "./statusBar";
import { SidebarWebviewProvider } from "./sidebarWebview";
import { Profile, lastUsedOf, projectPathOf, customProviderNameOf, customEnvVarNameOf, apiKeyOf, primaryModelId } from "./types";
import { uuid } from "./utils";
import { fetchProviderModels } from "./modelFetcher";
import { getModelPrice } from "./pricing";
import {
  modelsService,
  modelDisplayName,
  modelPriceSummary,
  modelContextString,
  modelCapabilitySummary,
  fullModelId,
} from "./modelsService";

let store: ProfileStore;
let statusBar: StatusBarManager;
let webviewProvider: SidebarWebviewProvider;

export function activate(context: vscode.ExtensionContext) {
  store = new ProfileStore();
  store.load();

  statusBar = new StatusBarManager();
  context.subscriptions.push(statusBar);

  // Webview view (primary UI)
  webviewProvider = new SidebarWebviewProvider(context.extensionUri, store);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(SidebarWebviewProvider.viewType, webviewProvider)
  );

  // Register commands
  context.subscriptions.push(
    vscode.commands.registerCommand("ai-profiles.launchProfile", async (arg: any) => {
      const id = resolveProfileId(arg);
      if (!id) return;
      const profile = store.getById(id);
      if (profile) {
        await promptModelAndLaunch(profile);
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("ai-profiles.selectAndLaunch", selectAndLaunch)
  );
  context.subscriptions.push(
    vscode.commands.registerCommand("ai-profiles.createProfile", createProfile)
  );
  context.subscriptions.push(
    vscode.commands.registerCommand("ai-profiles.editProfile", (arg: any) => {
      editProfile(resolveProfileId(arg));
    })
  );
  context.subscriptions.push(
    vscode.commands.registerCommand("ai-profiles.deleteProfile", (arg: any) => {
      deleteProfile(resolveProfileId(arg));
    })
  );
  context.subscriptions.push(
    vscode.commands.registerCommand("ai-profiles.importConfigs", importConfigs)
  );
  context.subscriptions.push(
    vscode.commands.registerCommand("ai-profiles.refresh", refresh)
  );
  context.subscriptions.push(
    vscode.commands.registerCommand("ai-profiles.openConfigEditor", openConfigEditor)
  );

  // Restore last used
  const lastUsed = store.getAll()
    .filter(p => lastUsedOf(p))
    .sort((a, b) => (lastUsedOf(b) || 0) - (lastUsedOf(a) || 0))[0];
  if (lastUsed) statusBar.setProfile(lastUsed.name);
}

export function deactivate() {}

function resolveProfileId(arg: any): string | undefined {
  if (!arg) return undefined;
  if (typeof arg === "string") return arg;
  if (arg.profile?.id) return arg.profile.id;
  if (arg.id) return arg.id;
  return undefined;
}

function formatProfileLabel(profile: Profile): string {
  const duplicates = store.getAll().filter(p => p.name === profile.name && p.id !== profile.id);
  if (duplicates.length === 0) return profile.name;
  if (projectPathOf(profile)) return `${profile.name} • ${path.basename(projectPathOf(profile))}`;
  const models = profile.models || (profile.modelId ? [profile.modelId] : []);
  return `${profile.name} • ${models[0]?.split("/").pop() || profile.modelName || ""}`;
}

async function selectAndLaunch() {
  const profiles = store.getAll();
  if (profiles.length === 0) {
    vscode.window.showInformationMessage("Belum ada profile. Buat profile baru dulu.", "Buat Profile")
      .then(sel => { if (sel === "Buat Profile") vscode.commands.executeCommand("ai-profiles.createProfile"); });
    return;
  }

  const items = profiles.map(p => {
    const models = p.models || (p.modelId ? [p.modelId] : []);
    const desc = models[0]?.split("/").pop() || p.modelName || "";
    return {
      label: formatProfileLabel(p),
      description: desc,
      detail: p.provider === "opencode-go" ? "OpenCode Go" : p.provider === "custom" ? customProviderNameOf(p) || "Custom" : p.provider,
      id: p.id,
    };
  });

  const picked = await vscode.window.showQuickPick(items, {
    placeHolder: "Pilih profile untuk launch opencode",
    matchOnDescription: true,
    matchOnDetail: true,
  });

  if (!picked) return;
  const profile = store.getById(picked.id);
  if (!profile) return;
  await promptModelAndLaunch(profile);
}

async function promptModelAndLaunch(profile: Profile): Promise<void> {
  const currentModel = primaryModelId(profile);
  const prov = profile.provider;

  const [apiModels, cliModels] = await Promise.all([
    fetchProviderModels(prov, apiKeyOf(profile)),
    modelsService.loadModels(true),
  ]);

  const modelMap = new Map<string, { fullId: string; name: string }>();

  const configured = profile.models || (profile.modelId ? [profile.modelId] : []);
  for (const m of configured) {
    if (m) modelMap.set(m, { fullId: m, name: m.split("/").pop() || m });
  }

  for (const m of apiModels) {
    if (!modelMap.has(m.fullId)) {
      modelMap.set(m.fullId, { fullId: m.fullId, name: m.name || m.id });
    }
  }

  for (const m of cliModels) {
    if (m.providerID === prov) {
      const fid = fullModelId(m);
      if (!modelMap.has(fid)) {
        modelMap.set(fid, { fullId: fid, name: modelDisplayName(m) });
      }
    }
  }

  const allModels = Array.from(modelMap.values());
  let chosenModel = currentModel;

  if (allModels.length > 1) {
    const items = allModels.map((m) => {
      const isDefault = m.fullId === currentModel;
      const price = getModelPrice(m.fullId);
      const priceStr = price
        ? `$${price.inputPrice.toFixed(2)}/$${price.outputPrice.toFixed(2)}`
        : "";
      const ctxStr = price ? `${(price.contextWindow / 1000).toFixed(0)}K` : "";
      return {
        label: isDefault ? `$(play) ${m.name} (Default)` : m.name,
        description: `${m.fullId}${priceStr ? ` | ${priceStr}` : ""}${ctxStr ? ` | ${ctxStr}` : ""}`,
        fullId: m.fullId,
      };
    });

    items.sort((a, b) => (a.fullId === currentModel ? -1 : b.fullId === currentModel ? 1 : 0));

    const picked = await vscode.window.showQuickPick(items, {
      placeHolder: `Pilih model untuk ${profile.name} (Enter = default)`,
      matchOnDescription: true,
    });

    if (!picked) return;
    chosenModel = picked.fullId;
  }

  await launchInTerminal(profile, chosenModel);
  store.markUsed(profile.id);
  statusBar.setProfile(profile.name);
  webviewProvider.refresh();
}

async function createProfile() {
  const name = await vscode.window.showInputBox({
    prompt: "Nama profile",
    placeHolder: "contoh: OpenCode Go - Pribadi",
    validateInput: v => v?.trim() ? null : "Nama tidak boleh kosong",
  });
  if (!name) return;

  const trimmedName = name.trim();
  const uniqueName = store.suggestUniqueName(trimmedName);
  if (uniqueName !== trimmedName) {
    const keep = await vscode.window.showWarningMessage(
      `Nama "${trimmedName}" sudah digunakan. Ganti menjadi "${uniqueName}"?`,
      { modal: true }, "Ya, ganti", "Batal"
    );
    if (keep !== "Ya, ganti") return;
  }

  const provider = await vscode.window.showQuickPick([
    { label: "OpenCode Go", description: "opencode-go" },
    { label: "DeepSeek", description: "deepseek" },
    { label: "Anthropic", description: "anthropic" },
    { label: "OpenAI", description: "openai" },
    { label: "Google", description: "google" },
    { label: "Groq", description: "groq" },
    { label: "Together", description: "together" },
    { label: "Custom", description: "custom" },
  ], { placeHolder: "Pilih provider" });
  if (!provider) return;

  const apiKey = await vscode.window.showInputBox({
    prompt: "API Key", password: true, placeHolder: "sk-...",
    validateInput: v => v?.trim() ? null : "API Key tidak boleh kosong",
  });
  if (!apiKey) return;

  let customProviderName: string | undefined;
  let customEnvVarName: string | undefined;
  if (provider.description === "custom") {
    customProviderName = (await vscode.window.showInputBox({
      prompt: "Nama custom provider", placeHolder: "kimi-for-coding",
    })) || undefined;
    customEnvVarName = (await vscode.window.showInputBox({
      prompt: "Nama environment variable API key", placeHolder: "KIMI_API_KEY",
    })) || undefined;
  }

  // Fetch models from provider API + CLI
  const allFetched = await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: "Memuat model..." },
    async () => {
      const [apiModels, cliModels] = await Promise.all([
        fetchProviderModels(provider.description, apiKey.trim()),
        modelsService.loadModels(true),
      ]);

      const modelMap = new Map<string, { fullId: string; name: string; source: string }>();

      // API models first (higher priority)
      for (const m of apiModels) {
        modelMap.set(m.fullId, { fullId: m.fullId, name: m.name || m.id, source: "api" });
      }

      // CLI models for the same provider
      const prov = provider.description;
      for (const m of cliModels) {
        if (m.providerID === prov) {
          const fid = fullModelId(m);
          if (!modelMap.has(fid)) {
            modelMap.set(fid, { fullId: fid, name: modelDisplayName(m), source: "cli" });
          }
        }
      }

      return Array.from(modelMap.values());
    }
  );

  let modelIdArr: string[] = [];
  if (allFetched.length > 0) {
    const items = allFetched.map((m) => {
      const price = getModelPrice(m.fullId);
      const priceStr = price
        ? `$${price.inputPrice.toFixed(2)}/$${price.outputPrice.toFixed(2)}`
        : "";
      const ctxStr = price ? `${(price.contextWindow / 1000).toFixed(0)}K` : "";
      const srcLabel = m.source === "api" ? "$(globe) API" : "$(database) opencode";
      return {
        label: m.name,
        description: `${m.fullId}${priceStr ? ` | ${priceStr}` : ""}${ctxStr ? ` | ${ctxStr}` : ""}`,
        detail: srcLabel,
        fullId: m.fullId,
      };
    });
    const picked = await vscode.window.showQuickPick(items, {
      placeHolder: "Pilih model",
      matchOnDescription: true, matchOnDetail: true,
    });
    if (picked) {
      modelIdArr = [picked.fullId];
    }
  } else {
    const fallback = await vscode.window.showInputBox({
      prompt: "Model ID (gagal fetch dari provider & opencode)",
      placeHolder: "deepseek/deepseek-chat",
    });
    if (fallback) modelIdArr = [fallback.trim()];
  }

  const projectPath = await vscode.window.showInputBox({
    prompt: "Project path (opsional)", placeHolder: "/Users/.../project",
  }) || undefined;

  const newProfile: Profile = {
    id: uuid(),
    name: uniqueName,
    provider: provider.description,
    apiKey: apiKey.trim(),
    models: modelIdArr,
    modelId: modelIdArr[0] || "",
    modelName: modelIdArr[0]?.split("/").pop() || "",
    projectPath,
    customProviderName,
    customEnvVarName,
    createdAt: Date.now(),
  };

  store.add(newProfile);
  webviewProvider.refresh();
  webviewProvider.refresh();
  vscode.window.showInformationMessage(`Profile "${uniqueName}" berhasil dibuat`);
}

async function editProfile(profileId?: string) {
  let profile: Profile | undefined;
  if (profileId) {
    profile = store.getById(profileId);
  } else {
    const profiles = store.getAll();
    if (profiles.length === 0) return;
    const items = profiles.map(p => ({ label: formatProfileLabel(p), description: p.modelName || "", id: p.id }));
    const picked = await vscode.window.showQuickPick(items, { placeHolder: "Pilih profile yang akan diedit" });
    if (!picked) return;
    profile = store.getById(picked.id);
  }
  if (!profile) return;

  const name = await vscode.window.showInputBox({
    prompt: "Nama profile", value: profile.name,
    validateInput: v => v?.trim() ? null : "Nama tidak boleh kosong",
  });
  if (!name) return;

  const apiKey = await vscode.window.showInputBox({
    prompt: "API Key", value: apiKeyOf(profile), password: true,
    validateInput: v => v?.trim() ? null : "API Key tidak boleh kosong",
  });
  if (!apiKey) return;

  // Fetch models from provider API + CLI
  const allFetched = await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: "Memuat model..." },
    async () => {
      const [apiModels, cliModels] = await Promise.all([
        fetchProviderModels(profile.provider, apiKey.trim()),
        modelsService.loadModels(true),
      ]);

      const modelMap = new Map<string, { fullId: string; name: string; source: string }>();

      for (const m of apiModels) {
        modelMap.set(m.fullId, { fullId: m.fullId, name: m.name || m.id, source: "api" });
      }

      const prov = profile.provider;
      for (const m of cliModels) {
        if (m.providerID === prov) {
          const fid = fullModelId(m);
          if (!modelMap.has(fid)) {
            modelMap.set(fid, { fullId: fid, name: modelDisplayName(m), source: "cli" });
          }
        }
      }

      return Array.from(modelMap.values());
    }
  );

  let modelIdArr = profile.models || (profile.modelId ? [profile.modelId] : []);
  if (allFetched.length > 0) {
    const items = allFetched.map((m) => {
      const price = getModelPrice(m.fullId);
      const priceStr = price
        ? `$${price.inputPrice.toFixed(2)}/$${price.outputPrice.toFixed(2)}`
        : "";
      const ctxStr = price ? `${(price.contextWindow / 1000).toFixed(0)}K` : "";
      const srcLabel = m.source === "api" ? "$(globe) API" : "$(database) opencode";
      return {
        label: m.name,
        description: `${m.fullId}${priceStr ? ` | ${priceStr}` : ""}${ctxStr ? ` | ${ctxStr}` : ""}`,
        detail: srcLabel,
        fullId: m.fullId,
      };
    });
    const picked = await vscode.window.showQuickPick(items, {
      placeHolder: `Model saat ini: ${modelIdArr[0] || "-"} (pilih untuk ganti)`,
      matchOnDescription: true, matchOnDetail: true,
    });
    if (picked) {
      modelIdArr = [picked.fullId];
    }
  } else {
    const fallback = await vscode.window.showInputBox({
      prompt: "Model ID (gagal fetch dari provider & opencode)",
      value: modelIdArr[0] || "",
      placeHolder: "deepseek/deepseek-chat",
    });
    if (fallback) modelIdArr = [fallback.trim()];
  }

  const projectPath = await vscode.window.showInputBox({
    prompt: "Project path (opsional)", value: projectPathOf(profile) || "",
  }) || undefined;

  store.update({
    ...profile,
    name: name.trim(),
    apiKey: apiKey.trim(),
    models: modelIdArr,
    modelId: modelIdArr[0] || profile.modelId,
    modelName: modelIdArr[0]?.split("/").pop() || profile.modelName,
    projectPath,
  });
  webviewProvider.refresh();
  webviewProvider.refresh();
  vscode.window.showInformationMessage(`Profile "${name}" berhasil diupdate`);
}

async function deleteProfile(profileId?: string) {
  let picked: { label: string; id: string } | undefined;
  if (profileId) {
    const p = store.getById(profileId);
    if (!p) return;
    picked = { label: formatProfileLabel(p), id: p.id };
  } else {
    const profiles = store.getAll();
    if (profiles.length === 0) return;
    const items = profiles.map(p => ({ label: formatProfileLabel(p), description: p.modelName || "", id: p.id }));
    const sel = await vscode.window.showQuickPick(items, { placeHolder: "Pilih profile yang akan dihapus" });
    if (!sel) return;
    picked = sel;
  }

  const confirm = await vscode.window.showWarningMessage(
    `Hapus profile "${picked.label}"?`, { modal: true }, "Hapus"
  );
  if (confirm !== "Hapus") return;

  store.delete(picked.id);
  webviewProvider.refresh();
  webviewProvider.refresh();
  vscode.window.showInformationMessage(`Profile "${picked.label}" berhasil dihapus`);
}

async function importConfigs() {
  const found = scanForConfigs();
  if (found.length === 0) {
    vscode.window.showInformationMessage("Tidak ditemukan config opencode.");
    return;
  }

  const existing = store.getAll();
  const newProfiles = found.filter(f => !existing.some(e => e.apiKey === f.apiKey));
  if (newProfiles.length === 0) {
    vscode.window.showInformationMessage("Semua config sudah terimport.");
    return;
  }

  const items = newProfiles.map(p => ({
    label: p.name, description: p.provider, detail: p.modelId || undefined, id: p.id,
  }));

  const picked = await vscode.window.showQuickPick(items, {
    placeHolder: `Pilih config untuk diimport (${newProfiles.length} ditemukan)`,
    canPickMany: true,
  });
  if (!picked || picked.length === 0) return;

  for (const item of picked) {
    const p = newProfiles.find(n => n.id === item.id);
    if (p) store.add(p);
  }

  webviewProvider.refresh();
  webviewProvider.refresh();
  vscode.window.showInformationMessage(`${picked.length} profile berhasil diimport`);
}

async function refresh() {
  store.load();
  webviewProvider.refresh();
  webviewProvider.refresh();
  const lastUsed = store.getAll().filter(p => lastUsedOf(p)).sort((a, b) => (lastUsedOf(b) || 0) - (lastUsedOf(a) || 0))[0];
  if (lastUsed) statusBar.setProfile(lastUsed.name);
  else statusBar.clearProfile();
  vscode.window.showInformationMessage(`Profiles: ${store.getAll().length} — Refresh berhasil`);
}

async function openConfigEditor() {
  const panel = vscode.window.createWebviewPanel(
    "openCodeConfigEditor",
    "OpenCode Config Editor",
    vscode.ViewColumn.One,
    { enableScripts: true }
  );

  const fs = require("fs");
  const path = require("path");
  const homedir = require("os").homedir();

  const configPath = path.join(homedir, ".config", "opencode", "opencode.jsonc");
  const authPath = path.join(homedir, ".local", "share", "opencode", "auth.json");

  let configContent = "";
  try { configContent = fs.readFileSync(configPath, "utf-8"); } catch { configContent = "{}"; }
  let authContent = "";
  try { authContent = fs.readFileSync(authPath, "utf-8"); } catch { authContent = "{}"; }

  panel.webview.html = `<!DOCTYPE html>
<html>
<head><style>
body{font-family:var(--vscode-font-family,sans-serif);padding:16px;color:var(--vscode-foreground);background:var(--vscode-editor-background)}
h2{margin:0 0 12px}
.tabs{display:flex;gap:4px;margin-bottom:16px;border-bottom:1px solid var(--vscode-widget-border)}
.tab{padding:8px 16px;cursor:pointer;border:none;background:transparent;color:var(--vscode-text-secondary);border-bottom:2px solid transparent}
.tab.active{color:var(--vscode-textLink-foreground);border-bottom-color:var(--vscode-textLink-foreground)}
.tab:hover{color:var(--vscode-foreground)}
.tab-content{display:none}
.tab-content.active{display:block}
pre{background:var(--vscode-input-background);padding:12px;border-radius:4px;overflow:auto;font-size:12px;max-height:400px}
.info{color:var(--vscode-text-secondary);font-size:12px;margin-bottom:8px}
</style></head>
<body>
<h2>OpenCode Config Editor</h2>
<div class="tabs">
  <button class="tab active" onclick="showTab('general',this)">General</button>
  <button class="tab" onclick="showTab('providers',this)">Providers</button>
  <button class="tab" onclick="showTab('mcp',this)">MCP Servers</button>
</div>
<div id="tab-general" class="tab-content active">
  <p class="info">Konfigurasi umum opencode dari ~/.config/opencode/opencode.jsonc</p>
  <pre>${escHtml(configContent)}</pre>
</div>
<div id="tab-providers" class="tab-content">
  <p class="info">Provider & API keys dari auth.json</p>
  <pre>${escHtml(authContent)}</pre>
</div>
<div id="tab-mcp" class="tab-content">
  <p class="info">MCP Servers — edit langsung di opencode.jsonc</p>
  <pre>${escHtml(configContent)}</pre>
</div>
<script>
function showTab(id,btn){
  document.querySelectorAll('.tab-content').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  document.getElementById('tab-'+id).classList.add('active');
  btn.classList.add('active');
}
function escHtml(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
</script>
</body>
</html>`;
}

function escHtml(s: string): string {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
