import * as vscode from "vscode";
import * as path from "path";
import { ProfileStore } from "./profileStore";
import { launchInTerminal } from "./terminalLauncher";
import { scanForConfigs } from "./importManager";
import { StatusBarManager } from "./statusBar";
import { SidebarWebviewProvider } from "./sidebarWebview";
import { Profile, lastUsedOf, projectPathOf, customProviderNameOf, customEnvVarNameOf, apiKeyOf, primaryModelId, cavemanLevel, CAVEMAN_INSTRUCTIONS, fallbackProfilesOf } from "./types";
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
import { checkProviderHealth, resolveHealthyProfile } from "./healthCheck";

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
  context.subscriptions.push(
    vscode.commands.registerCommand("ai-profiles.manageFallback", (arg: any) => {
      manageFallback(resolveProfileId(arg));
    })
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
      vscode.window.showInformationMessage("No profiles yet. Create one first.", "Create Profile")
      .then(sel => { if (sel === "Create Profile") vscode.commands.executeCommand("ai-profiles.createProfile"); });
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
    placeHolder: "Select a profile to launch opencode",
    matchOnDescription: true,
    matchOnDetail: true,
  });

  if (!picked) return;
  const profile = store.getById(picked.id);
  if (!profile) return;
  await promptModelAndLaunch(profile);
}

async function promptModelAndLaunch(profile: Profile): Promise<void> {
  const fbIds = fallbackProfilesOf(profile);
  let effectiveProfile = profile;
  let fallbackUsed = false;

  // Pre-launch health check + fallback chain
  if (fbIds.length > 0) {
    const resolved = await resolveHealthyProfile(store, profile, fbIds);
    effectiveProfile = resolved.profile;
    fallbackUsed = resolved.fallbackUsed;

    if (fallbackUsed) {
      vscode.window.showWarningMessage(
        `⚠️ Provider "${profile.name}" unavailable. Falling back to "${effectiveProfile.name}".`,
      );
    } else if (resolved.errors.length > 0) {
      // All failed but we still launch with original
      vscode.window.showWarningMessage(
        `⚠️ Health check failed for "${profile.name}" and all fallbacks. Proceeding anyway.`,
      );
    }
  }

  // Prompt if profile projectPath differs from current workspace
  const projPath = projectPathOf(effectiveProfile);
  const workspaceFolder =
    vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  if (projPath && workspaceFolder && projPath !== workspaceFolder) {
    const action = await vscode.window.showQuickPick(
      [
        { label: `Use this workspace`, description: workspaceFolder },
        { label: `Keep profile path`, description: projPath },
      ],
      { placeHolder: `"${effectiveProfile.name}" has a different project path. Use current workspace instead?` }
    );
    if (action?.label.startsWith("Use this")) {
      effectiveProfile = {
        ...effectiveProfile,
        projectPath: workspaceFolder,
        project_path: workspaceFolder,
      };
      vscode.window.showInformationMessage(
        `Project path for "${effectiveProfile.name}" set to: ${workspaceFolder}`
      );
    }
  }

  const currentModel = primaryModelId(effectiveProfile);
  const prov = effectiveProfile.provider;

  const [apiModels, cliModels] = await Promise.all([
    fetchProviderModels(prov, apiKeyOf(effectiveProfile)),
    modelsService.loadModels(true),
  ]);

  const modelMap = new Map<string, { fullId: string; name: string }>();

  const configured = effectiveProfile.models || (effectiveProfile.modelId ? [effectiveProfile.modelId] : []);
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
      placeHolder: `Pick a model for ${effectiveProfile.name}${fallbackUsed ? " (fallback)" : ""} (Enter = default)`,
      matchOnDescription: true,
    });

    if (!picked) return;
    chosenModel = picked.fullId;
  }

  await launchInTerminal(effectiveProfile, chosenModel);
  store.markUsed(profile.id); // Mark original profile
  if (fallbackUsed) store.markUsed(effectiveProfile.id); // Also mark fallback
  statusBar.setProfile(profile.name); // Show original profile name
  webviewProvider.refresh();
}

async function createProfile() {
  const name = await vscode.window.showInputBox({
    prompt: "Profile name",
    placeHolder: "e.g. OpenCode Go - Work",
    validateInput: v => v?.trim() ? null : "Name cannot be empty",
  });
  if (!name) return;

  const trimmedName = name.trim();
  const uniqueName = store.suggestUniqueName(trimmedName);
  if (uniqueName !== trimmedName) {
    const keep = await vscode.window.showWarningMessage(
      `Name "${trimmedName}" is already taken. Rename to "${uniqueName}"?`,
      { modal: true }, "Rename", "Cancel"
    );
    if (keep !== "Rename") return;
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
  ], { placeHolder: "Select provider" });
  if (!provider) return;

  const apiKey = await vscode.window.showInputBox({
    prompt: "API Key", password: true, placeHolder: "sk-...",
    validateInput: v => v?.trim() ? null : "API Key cannot be empty",
  });
  if (!apiKey) return;

  let customProviderName: string | undefined;
  let customEnvVarName: string | undefined;
  if (provider.description === "custom") {
    customProviderName = (await vscode.window.showInputBox({
      prompt: "Custom provider name", placeHolder: "kimi-for-coding",
    })) || undefined;
    customEnvVarName = (await vscode.window.showInputBox({
      prompt: "Environment variable name for API key", placeHolder: "KIMI_API_KEY",
    })) || undefined;
  }

  // Fetch models from provider API + CLI
  const allFetched = await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: "Fetching models..." },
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
      placeHolder: "Pick a model",
      matchOnDescription: true, matchOnDetail: true,
    });
    if (picked) {
      modelIdArr = [picked.fullId];
    }
  } else {
    const fallback = await vscode.window.showInputBox({
      prompt: "Model ID (could not fetch from provider or opencode)",
      placeHolder: "deepseek/deepseek-chat",
    });
    if (fallback) modelIdArr = [fallback.trim()];
  }

  const projectPath = await vscode.window.showInputBox({
    prompt: "Project path (optional)", placeHolder: "/Users/.../project",
  }) || undefined;

  // Caveman mode — how concise should LLM responses be
  const CAVEMAN_ITEMS = [
    { label: "0 — Off",  description: "0% saved",     detail: "Normal output: full explanations, greetings, sign-offs", level: 0 },
    { label: "1 — Mild", description: "~15% saved",   detail: "Shorter replies: skip greetings and sign-offs", level: 1 },
    { label: "2 — Compact", description: "~30% saved", detail: "Bullet points: avoid long sentences and unnecessary prose", level: 2 },
    { label: "3 — Terse", description: "~50% saved",   detail: "Shorthand: no pleasantries, code only when sufficient", level: 3 },
    { label: "4 — Minimal", description: "~65% saved", detail: "Minimal prose: facts and code only, maximum efficiency", level: 4 },
    { label: "5 — Caveman", description: "~80% saved", detail: "TELEGRAPHIC: keywords, code, facts. Done.", level: 5 },
  ];
  const cavemanPick = await vscode.window.showQuickPick(CAVEMAN_ITEMS, {
    placeHolder: "Caveman Mode — higher level = more token savings on LLM output",
  });

  // Quota limit (optional)
  const quotaLimit = await vscode.window.showInputBox({
    prompt: "Monthly spending limit (USD, optional)",
    placeHolder: "10",
    validateInput: v => {
      if (!v) return null;
      const n = parseFloat(v);
      if (isNaN(n) || n < 0) return "Enter a positive number";
      return null;
    },
  });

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
    cavemanLevel: cavemanPick?.level ?? 0,
    monthlyLimit: quotaLimit ? parseFloat(quotaLimit) : 0,
    monthlyUsed: 0,
    quotaResetDay: 1,
    createdAt: Date.now(),
  };

  store.add(newProfile);
  webviewProvider.refresh();

  // Prompt for fallback profile chain
  const otherProfiles = store.getAll().filter(p => p.id !== newProfile.id);
  if (otherProfiles.length > 0) {
    const addFallback = await vscode.window.showQuickPick(
      [
        { label: "Yes, add fallback", description: "Pick backup profiles in case this provider fails", value: true },
        { label: "No, skip", description: "Continue without fallback", value: false },
      ],
      { placeHolder: "Add fallback profile chain?" },
    );
    if (addFallback?.value) {
      const fbItems = otherProfiles.map(p => ({
        label: formatProfileLabel(p),
        description: p.provider === "custom" ? (customProviderNameOf(p) || "Custom") : p.provider,
        detail: (p.models || [])[0]?.split("/").pop() || "",
        id: p.id,
      }));
      const picked = await vscode.window.showQuickPick(fbItems, {
        placeHolder: "Pick fallback profiles in priority order",
        canPickMany: true,
      });
      if (picked && picked.length > 0) {
        const fbIds = picked.map(p => p.id);
        store.update({ ...newProfile, fallbackProfiles: fbIds });
        webviewProvider.refresh();
      }
    }
  }

  vscode.window.showInformationMessage(`Profile "${uniqueName}" created successfully`);
}

async function editProfile(profileId?: string) {
  let profile: Profile | undefined;
  if (profileId) {
    profile = store.getById(profileId);
  } else {
    const profiles = store.getAll();
    if (profiles.length === 0) return;
    const items = profiles.map(p => ({ label: formatProfileLabel(p), description: p.modelName || "", id: p.id }));
    const picked = await vscode.window.showQuickPick(items, { placeHolder: "Select a profile to edit" });
    if (!picked) return;
    profile = store.getById(picked.id);
  }
  if (!profile) return;

  const name = await vscode.window.showInputBox({
    prompt: "Profile name", value: profile.name,
    validateInput: v => v?.trim() ? null : "Name cannot be empty",
  });
  if (!name) return;

  const apiKey = await vscode.window.showInputBox({
    prompt: "API Key", value: apiKeyOf(profile), password: true,
      validateInput: v => v?.trim() ? null : "API Key cannot be empty",
  });
  if (!apiKey) return;

  // Fetch models from provider API + CLI
  const allFetched = await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: "Fetching models..." },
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
      placeHolder: `Current model: ${modelIdArr[0] || "-"} (pick to change)`,
      matchOnDescription: true, matchOnDetail: true,
    });
    if (picked) {
      modelIdArr = [picked.fullId];
    }
  } else {
    const fallback = await vscode.window.showInputBox({
      prompt: "Model ID (could not fetch from provider or opencode)",
      value: modelIdArr[0] || "",
      placeHolder: "deepseek/deepseek-chat",
    });
    if (fallback) modelIdArr = [fallback.trim()];
  }

  const projectPath = await vscode.window.showInputBox({
    prompt: "Project path (optional)", value: projectPathOf(profile) || "",
  }) || undefined;

  // Caveman mode — how concise should LLM responses be
  const currentCaveman = cavemanLevel(profile);
  const CAVEMAN_EDIT_ITEMS = [
    { label: "0 — Off",  description: "0% saved",     detail: "Normal output: full explanations, greetings, sign-offs", level: 0 },
    { label: "1 — Mild", description: "~15% saved",   detail: "Shorter replies: skip greetings and sign-offs", level: 1 },
    { label: "2 — Compact", description: "~30% saved", detail: "Bullet points: avoid long sentences and unnecessary prose", level: 2 },
    { label: "3 — Terse", description: "~50% saved",   detail: "Shorthand: no pleasantries, code only when sufficient", level: 3 },
    { label: "4 — Minimal", description: "~65% saved", detail: "Minimal prose: facts and code only, maximum efficiency", level: 4 },
    { label: "5 — Caveman", description: "~80% saved", detail: "TELEGRAPHIC: keywords, code, facts. Done.", level: 5 },
  ];
  // Pre-select current level
  const cavemanPick = await vscode.window.showQuickPick(
    CAVEMAN_EDIT_ITEMS.map(c => ({ ...c, label: c.level === currentCaveman ? `$(circle-filled) ${c.label}` : `$(circle-outline) ${c.label}` })),
    { placeHolder: "Caveman Mode — higher level = more token savings on LLM output" },
  );

  store.update({
    ...profile,
    name: name.trim(),
    apiKey: apiKey.trim(),
    models: modelIdArr,
    modelId: modelIdArr[0] || profile.modelId,
    modelName: modelIdArr[0]?.split("/").pop() || profile.modelName,
    projectPath,
    cavemanLevel: cavemanPick?.level ?? currentCaveman,
  });
  webviewProvider.refresh();
  vscode.window.showInformationMessage(`Profile "${name}" updated successfully`);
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
    const sel = await vscode.window.showQuickPick(items, { placeHolder: "Select a profile to delete" });
    if (!sel) return;
    picked = sel;
  }

  const confirm = await vscode.window.showWarningMessage(
    `Delete profile "${picked.label}"?`, { modal: true }, "Delete"
  );
  if (confirm !== "Delete") return;

  store.delete(picked.id);
  webviewProvider.refresh();
  vscode.window.showInformationMessage(`Profile "${picked.label}" deleted`);
}

async function importConfigs() {
  const found = scanForConfigs();
  if (found.length === 0) {
    vscode.window.showInformationMessage("No opencode configs found.");
    return;
  }

  const existing = store.getAll();
  const newProfiles = found.filter(f => !existing.some(e => e.apiKey === f.apiKey));
  if (newProfiles.length === 0) {
    vscode.window.showInformationMessage("All configs already imported.");
    return;
  }

  const items = newProfiles.map(p => ({
    label: p.name, description: p.provider, detail: p.modelId || undefined, id: p.id,
  }));

  const picked = await vscode.window.showQuickPick(items, {
    placeHolder: `Select configs to import (${newProfiles.length} found)`,
    canPickMany: true,
  });
  if (!picked || picked.length === 0) return;

  for (const item of picked) {
    const p = newProfiles.find(n => n.id === item.id);
    if (p) store.add(p);
  }

  webviewProvider.refresh();
  vscode.window.showInformationMessage(`${picked.length} profile(s) imported successfully`);
}

async function refresh() {
  store.load();
  webviewProvider.refresh();
  const lastUsed = store.getAll().filter(p => lastUsedOf(p)).sort((a, b) => (lastUsedOf(b) || 0) - (lastUsedOf(a) || 0))[0];
  if (lastUsed) statusBar.setProfile(lastUsed.name);
  else statusBar.clearProfile();
  vscode.window.showInformationMessage(`Profiles: ${store.getAll().length} — Refreshed`);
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
   <p class="info">OpenCode general config from ~/.config/opencode/opencode.jsonc</p>
  <pre>${escHtml(configContent)}</pre>
</div>
<div id="tab-providers" class="tab-content">
  <p class="info">Provider & API keys from auth.json</p>
  <pre>${escHtml(authContent)}</pre>
</div>
<div id="tab-mcp" class="tab-content">
  <p class="info">MCP Servers — edit directly in opencode.jsonc</p>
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

async function manageFallback(profileId?: string) {
  let profile: Profile | undefined;
  if (profileId) {
    profile = store.getById(profileId);
  } else {
    const profiles = store.getAll();
    if (profiles.length === 0) {
      vscode.window.showInformationMessage("No profiles yet.");
      return;
    }
    const items = profiles.map(p => ({
      label: formatProfileLabel(p),
      description: p.provider,
      id: p.id,
    }));
    const picked = await vscode.window.showQuickPick(items, {
      placeHolder: "Select a profile to configure fallback chain",
    });
    if (!picked) return;
    profile = store.getById(picked.id);
  }
  if (!profile) return;

  const currentFb = fallbackProfilesOf(profile);
  const otherProfiles = store.getAll().filter(p => p.id !== profile.id);

  const fbItems = otherProfiles.map(p => {
    const isSelected = currentFb.includes(p.id);
    return {
      label: `$(${isSelected ? "circle-filled" : "circle-outline"}) ${formatProfileLabel(p)}`,
      description: p.provider === "custom" ? (customProviderNameOf(p) || "Custom") : p.provider,
      detail: (p.models || [])[0]?.split("/").pop() || "",
      id: p.id,
      picked: isSelected,
    };
  });

  const picked = await vscode.window.showQuickPick(fbItems, {
    placeHolder: `Configure fallback chain for "${profile.name}" (pick in priority order)`,
    canPickMany: true,
  });

  if (!picked) return;

  const fbIds = picked.map(p => p.id);
  const updated = { ...profile, fallbackProfiles: fbIds, fallback_profiles: fbIds };
  store.update(updated);
  webviewProvider.refresh();

  if (fbIds.length > 0) {
    const fbNames = fbIds.map(id => store.getById(id)?.name || id).join(" → ");
    vscode.window.showInformationMessage(
      `Fallback chain for "${profile.name}": ${fbNames}`,
    );
  } else {
    vscode.window.showInformationMessage(
      `Fallback chain for "${profile.name}" cleared.`,
    );
  }
}
