import * as vscode from "vscode";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { Profile, primaryModelId, projectPathOf, apiKeyOf, customProviderNameOf, cavemanLevel, CAVEMAN_INSTRUCTIONS, fallbackProfilesOf, rtkEnabledOf } from "./types";
import { buildEnvVarCommand } from "./configGenerator";

function defaultModelForProvider(provider: string): string {
  try {
    const cfgPath = path.join(os.homedir(), ".config", "opencode", "opencode.jsonc");
    const txt = fs.readFileSync(cfgPath, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    const cfg = JSON.parse(txt);
    const p = cfg.provider && cfg.provider[provider];
    if (p && p.models) {
      const first = Object.keys(p.models)[0];
      if (first) return `${provider}/${first}`;
    }
  } catch { /* ignore */ }
  return "";
}

function readGlobalConfig(): Record<string, unknown> {
  try {
    const cfgPath = path.join(os.homedir(), ".config", "opencode", "opencode.jsonc");
    const txt = fs.readFileSync(cfgPath, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    return JSON.parse(txt);
  } catch {
    return {};
  }
}

const OPENCODE_AUTH_PATH = path.join(os.homedir(), ".local", "share", "opencode", "auth.json");

/**
 * opencode-go is a BUILT-IN provider: it reads its API key from
 * `auth.json["opencode-go"].key` (not from env/options). To let a profile
 * switch keys for the same built-in provider, we overwrite that single key
 * with the profile's api_key right before launch. The next Run of any
 * opencode-go profile will overwrite it again, so auth.json always matches
 * the last launched profile — which is exactly the desired "switch key" behavior.
 */
function applyOpencodeGoKey(profile: Profile): void {
  if (profile.provider !== "opencode-go") return;
  const key = apiKeyOf(profile);
  if (!key) return;
  try {
    let auth: Record<string, unknown> = {};
    if (fs.existsSync(OPENCODE_AUTH_PATH)) {
      auth = JSON.parse(fs.readFileSync(OPENCODE_AUTH_PATH, "utf8"));
    }
    if (!auth["opencode-go"] || typeof auth["opencode-go"] !== "object") {
      auth["opencode-go"] = { type: "api" };
    }
    (auth["opencode-go"] as Record<string, unknown>).key = key;
    fs.writeFileSync(OPENCODE_AUTH_PATH, JSON.stringify(auth, null, 2), "utf-8");
  } catch (e) {
    console.error("Failed to apply opencode-go key:", e);
  }
}

/**
 * opencode TUI ignores `-m` and `OPENCODE_CONFIG_CONTENT` for the active model.
 * The reliable way to pin a model/provider in TUI mode is a local `opencode.jsonc`
 * in the launch directory. opencode REPLACES (not merges) the provider object with
 * the cwd config.
 *
 * - For BUILT-IN providers (e.g. `opencode-go`) we only override `name` (so the
 *   TUI shows the profile's label, e.g. "Opencode (UNU)") — built-ins need no
 *   npm/baseURL copied, and the key comes from auth.json (swapped separately).
 * - For other providers we copy the FULL global provider definition and only
 *   override the apiKey, otherwise the model list is lost → `Model not found`.
 */
function writeRunConfig(profile: Profile, model: string): string {
  const runDir = path.join(os.homedir(), ".ai-profiles", "run", profile.id);
  fs.mkdirSync(runDir, { recursive: true });

  let providerName = profile.provider;
  if (profile.provider === "custom") providerName = customProviderNameOf(profile) || "custom";

  let providerDef: Record<string, unknown>;

  if (profile.provider === "opencode-go") {
    // built-in key swap + preserve global provider config (baseURL, models, etc.) with profile name
    const globalCfg = readGlobalConfig();
    const providers = (globalCfg.provider as Record<string, Record<string, unknown>>) || {};
    const globalProvider = providers["opencode-go"] || {};
    providerDef = { ...globalProvider, name: profile.name };
  } else {
    const globalCfg = readGlobalConfig();
    const providers = (globalCfg.provider as Record<string, Record<string, unknown>>) || {};
    const globalProvider = providers[providerName] || {};
    providerDef = { ...globalProvider };
    const options: Record<string, unknown> = { ...(providerDef.options as object || {}) };
    options.apiKey = apiKeyOf(profile);
    providerDef.options = options;
  }

  const config: Record<string, unknown> = {
    model,
    provider: {
      [providerName]: providerDef,
    },
  };

  // Caveman mode: inject instruction into config
  const cl = cavemanLevel(profile);
  if (cl > 0 && CAVEMAN_INSTRUCTIONS[cl]) {
    config.instruction = CAVEMAN_INSTRUCTIONS[cl];
  }

  // RTK (Real-time Token Saver): always ON — compress & prune tool_result aggressively
  config.compaction = { auto: true, prune: true };

  fs.writeFileSync(path.join(runDir, "opencode.jsonc"), JSON.stringify(config, null, 2), "utf-8");
  return runDir;
}

export async function launchInTerminal(profile: Profile, overrideModel?: string): Promise<void> {
  // opencode-go is a built-in provider that reads its key from auth.json.
  // Swap the key there so this profile's key is active for the launch.
  applyOpencodeGoKey(profile);

  const envCommands = buildEnvVarCommand(profile);
  const envStr = envCommands.join(" && ");

  let model = overrideModel || primaryModelId(profile);
  if (!model) model = defaultModelForProvider(profile.provider);

  // TUI reads model from a local opencode.jsonc in cwd
  const runDir = model ? writeRunConfig(profile, model) : path.join(os.homedir(), ".ai-profiles", "run", profile.id);
  fs.mkdirSync(runDir, { recursive: true });

  const projPath = projectPathOf(profile);
  const workspaceFolder =
    vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;

  // Priority: profile's project path → workspace folder opened in IDE
  // If neither is available, ask user to pick a folder
  let workDir = projPath || workspaceFolder;

  if (!workDir) {
    const picked = await vscode.window.showOpenDialog({
      canSelectFolders: true,
      canSelectFiles: false,
      canSelectMany: false,
      openLabel: "Select Project Folder",
      title: "Select a project folder for opencode",
    });
    if (picked && picked.length > 0) {
      workDir = picked[0].fsPath;
    } else {
      vscode.window.showWarningMessage(
        "No project folder selected. Open a folder in the IDE or select one to launch opencode."
      );
      return;
    }
  }

  const cdCommand = `cd "${workDir}" && `;

  // -m kept for `opencode run` users; TUI relies on the written config
  const modelFlag = model ? ` -m "${model}"` : "";

  // Copy run config (opencode.jsonc) into the actual workDir so opencode reads it
  if (model && workDir !== runDir) {
    const srcConfig = path.join(runDir, "opencode.jsonc");
    const destConfig = path.join(workDir, "opencode.jsonc");
    try {
      if (fs.existsSync(srcConfig)) {
        fs.copyFileSync(srcConfig, destConfig);
      }
    } catch (e) {
      console.warn("Could not copy opencode.jsonc to workDir:", e);
    }
  }

  const fullCommand = `${envStr} && ${cdCommand}opencode${modelFlag}`;

  const terminal = vscode.window.createTerminal({
    name: `${profile.name} — opencode`,
    cwd: workDir,
    env: {},
  });

  terminal.show();
  terminal.sendText(fullCommand, true);
}
