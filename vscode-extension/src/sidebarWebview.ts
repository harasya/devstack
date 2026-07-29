import * as vscode from "vscode";
import { ProfileStore } from "./profileStore";
import { Profile, providerColor, providerLabel, timeAgo, PROVIDER_OPTIONS } from "./types";
import { getModelPrice, formatPrice, modelContextLabel } from "./pricing";

interface SaveProfilePayload {
  id?: string;
  name: string;
  provider: string;
  apiKey: string;
  models?: string[];
  modelId?: string;
  modelName?: string;
  projectPath?: string;
  notes?: string;
  customProviderName?: string;
  customEnvVarName?: string;
  cavemanLevel?: number;
  monthlyLimit?: number;
  monthlyUsed?: number;
  quotaResetDay?: number;
  rtkEnabled?: boolean;
}

export class SidebarWebviewProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = "aiProfilesWebview";
  private _view?: vscode.WebviewView;

  constructor(
    private readonly _extensionUri: vscode.Uri,
    private store: ProfileStore,
  ) {}

  private _getNonce(): string {
    let text = "";
    const possible = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    for (let i = 0; i < 32; i++) {
      text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
  }

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    this._view = webviewView;
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this._extensionUri, "out")],
    };
    const nonce = this._getNonce();
    webviewView.webview.html = this._getHtml(webviewView.webview, nonce);

    // Push profiles immediately (VS Code buffers until webview is ready)
    this._postProfiles();

    webviewView.webview.onDidReceiveMessage((msg) => {
      switch (msg.type) {
        case "ready":
          this._postProfiles();
          break;
        case "createProfile":
          vscode.commands.executeCommand("ai-profiles.createProfile");
          break;
        case "editProfile":
          vscode.commands.executeCommand("ai-profiles.editProfile", msg.id);
          break;
        case "deleteProfile":
          vscode.commands.executeCommand("ai-profiles.deleteProfile", msg.id);
          break;
        case "launchProfile":
          vscode.commands.executeCommand("ai-profiles.launchProfile", msg.id);
          break;
        case "refresh":
          vscode.commands.executeCommand("ai-profiles.refresh");
          break;
        case "openConfigEditor":
          vscode.commands.executeCommand("ai-profiles.openConfigEditor");
          break;
        case "saveProfile":
          this._handleSave(msg.profile);
          break;
      }
    });
  }

  refresh(): void {
    if (this._view) this._postProfiles();
  }

  private _postProfiles(): void {
    const allProfiles = this.store.getAll();
    const profileMap = new Map(allProfiles.map(p => [p.id, p.name]));
    const profiles = this._getSorted().map((p) => {
      const models = p.models || (p.modelId ? [p.modelId] : []);
      const modelPricing: Record<string, { input: string; output: string; ctx: string } | null> = {};
      for (const m of models) {
        const price = getModelPrice(m);
        modelPricing[m] = price
          ? { input: formatPrice(price.inputPrice), output: formatPrice(price.outputPrice), ctx: modelContextLabel(price.contextWindow) }
          : null;
      }
      const fbIds = p.fallbackProfiles || p.fallback_profiles || [];
      const fbNames = fbIds.map((id: string) => profileMap.get(id) || id);
      return { ...p, _modelPricing: modelPricing, _fbNames: fbNames };
    });
    this._view?.webview.postMessage({ type: "profiles", profiles, providerOptions: PROVIDER_OPTIONS });
  }

  private _handleSave(data: SaveProfilePayload): void {
    const existing = data.id ? this.store.getById(data.id) : undefined;
    const models = data.models || (data.modelId ? [data.modelId] : []);
    const profile: Profile = {
      id: existing?.id || "",
      name: data.name,
      provider: data.provider,
      apiKey: data.apiKey,
      models,
      modelId: models[0] || existing?.modelId || "",
      modelName: data.modelName || models[0]?.split("/").pop() || "",
      projectPath: data.projectPath || existing?.projectPath,
      notes: data.notes || existing?.notes,
      customProviderName: data.customProviderName || existing?.customProviderName,
      customEnvVarName: data.customEnvVarName || existing?.customEnvVarName,
      cavemanLevel: data.cavemanLevel ?? existing?.cavemanLevel ?? 0,
      monthlyLimit: data.monthlyLimit ?? existing?.monthlyLimit ?? 0,
      monthlyUsed: data.monthlyUsed ?? existing?.monthlyUsed ?? 0,
      quotaResetDay: data.quotaResetDay ?? existing?.quotaResetDay ?? 1,
      rtkEnabled: true, // always-on
      createdAt: existing?.createdAt || Date.now(),
    };
    if (existing) {
      this.store.update(profile);
    } else {
      const { uuid } = require("./utils");
      profile.id = uuid();
      this.store.add(profile);
    }
    this.refresh();
  }

  private _getSorted(): Profile[] {
    const list = [...this.store.getAll()];
    list.sort((a, b) => {
      if (a.lastUsed && b.lastUsed) return b.lastUsed - a.lastUsed;
      if (a.lastUsed) return -1;
      if (b.lastUsed) return 1;
      return 0;
    });
    return list;
  }

  private _getHtml(webview: vscode.Webview, nonce: string): string {
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, "out", "webview.js"));
    return `<!DOCTYPE html>
<html lang=en>
<head>
<meta charset=UTF-8>
<meta http-equiv=Content-Security-Policy content="default-src 'none'; img-src ${webview.cspSource} https: data:; script-src ${webview.cspSource} 'nonce-${nonce}'; style-src ${webview.cspSource} 'unsafe-inline';">
<meta name=viewport content=width=device-width,initial-scale=1.0>
<style>
:root{--border:var(--vscode-widget-border,#333);--bg:var(--vscode-sideBar-background,#1e1e1e);--fg:var(--vscode-sideBar-foreground,#ccc);--card-bg:var(--vscode-editor-background,#252526);--hover:var(--vscode-list-hoverBackground,#2a2d2e);--selected:var(--vscode-list-activeSelectionBackground,#094771);--input-bg:var(--vscode-input-background,#3c3c3c);--input-fg:var(--vscode-input-foreground,#ccc);--btn-bg:var(--vscode-button-background,#0e639c);--btn-fg:var(--vscode-button-foreground,#fff);--ts:var(--vscode-descriptionForeground,#999);--font:var(--vscode-font-family,sans-serif);--fs:var(--vscode-font-size,13px)}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:var(--font);font-size:var(--fs);color:var(--fg);background:var(--bg);overflow:hidden;height:100vh;display:flex;flex-direction:column}
.header{display:flex;align-items:center;padding:6px 8px;border-bottom:1px solid var(--border);gap:6px;flex-shrink:0}
.header .logo{width:18px;height:18px;flex-shrink:0}
.header .title{font-weight:600;font-size:13px;flex:1}
.search{padding:6px 8px;flex-shrink:0}
.search input{width:100%;padding:4px 8px;background:var(--input-bg);color:var(--input-fg);border:1px solid var(--border);border-radius:4px;font-size:12px;outline:none}
.main{flex:1;position:relative;display:flex;min-height:0;overflow:hidden}
.list{flex:1;overflow-y:auto;padding:4px}
.item{display:flex;align-items:center;gap:8px;padding:8px;border-radius:6px;cursor:pointer}
.item:hover{background:var(--hover)}
.item.sel{background:var(--selected)}
.dot{width:10px;height:10px;border-radius:50%;flex-shrink:0}
.info{flex:1;min-width:0}
.info .nm{font-weight:500;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.info .mt{font-size:11px;color:var(--ts);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tm{font-size:10px;color:var(--ts);flex-shrink:0}
.footer{padding:4px 8px;border-top:1px solid var(--border);font-size:11px;color:var(--ts);flex-shrink:0}
.ver{font-size:9px;color:var(--ts);border:1px solid var(--border);border-radius:3px;padding:1px 4px;flex-shrink:0}
.dbg{font-size:10px;color:var(--ts);flex-shrink:0;white-space:pre-wrap;word-break:break-all;padding:2px 8px;display:none}
.dbg.on{display:block}
.detail{flex:1;overflow-y:auto;padding:12px}
.empty{display:none;position:absolute;inset:0;align-items:center;justify-content:center;color:var(--ts);text-align:center;font-size:13px;padding:20px;background:var(--bg);z-index:2}
.card{background:var(--card-bg);border:1px solid var(--border);border-radius:8px;padding:12px}
.card-hdr{display:flex;align-items:center;gap:8px;margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid var(--border)}
.card-hdr .nm{font-weight:600;flex:1}
.card-hdr button{padding:4px 10px;border:1px solid var(--border);background:transparent;color:var(--fg);border-radius:4px;cursor:pointer;font-size:11px}
.card-hdr button:hover{background:var(--hover)}
.card-hdr .lch{background:var(--btn-bg);color:var(--btn-fg);border:none}
.card-hdr .lch:hover{background:var(--btn-bg)}
.fld{margin-bottom:8px;font-size:12px}
.lbl{font-size:10px;color:var(--ts);text-transform:uppercase;letter-spacing:.5px}
.val{word-break:break-all}
.key{font-family:monospace;display:flex;align-items:center;gap:6px}
.key .mk{color:var(--ts)}
.key button{background:none;border:none;color:var(--ts);cursor:pointer;font-size:11px;padding:2px}
.key button:hover{color:var(--fg)}
.mtag{display:inline-block;background:var(--input-bg);border:1px solid var(--border);border-radius:3px;padding:2px 6px;font-size:10px;margin:2px 4px 2px 0}
::-webkit-scrollbar{width:6px}
::-webkit-scrollbar-thumb{background:var(--border);border-radius:3px}
</style>
</head>
<body>
<div class=header>
  <span class=title>AI Profiles</span>
</div>
<div class=search><input id=q placeholder="Search..."></div>
<div class=main id=main>
  <div class=list id=list></div>
  <div class=empty id=empty style="display:none"><p>Select or create a profile</p></div>
</div>
<div class=footer id=footer>0 profile</div>
<div class=dbg id=dbg></div>
<div class=detail id=detail style="display:none">
  <div class=card>
    <div class=card-hdr>
      <span class=dot id=dd></span>
      <span class=nm id=dn></span>
      <button class=lch id=dlb>Run</button>
      <button id=eb>Edit</button>
      <button id=xb>Del</button>
    </div>
    <div class=fld><div class=lbl>Provider</div><div class=val id=dp></div></div>
    <div class=fld><div class=lbl>API Key</div><div class=val id=dk></div></div>
    <div class=fld>
      <div class=lbl style="display:flex;align-items:center;gap:4px">
        <span>Models</span>
        <span id=mt style="cursor:pointer;font-size:10px;color:var(--ts)" title="Expand/collapse model list">▶</span>
      </div>
      <div class=val id=dm></div>
      <div id=md style="display:none;margin-top:4px"></div>
    </div>
    <div class=fld id=dpp style="display:none"><div class=lbl>Project</div><div class=val id=dpv></div></div>
    <div class=fld id=dcv style="display:none"><div class=lbl>Caveman Mode</div><div class=val id=dcvv></div></div>
    <div class=fld id=dfb style="display:none"><div class=lbl>Fallback Chain</div><div class=val id=dfbv></div></div>
    <div class=fld id=dq style="display:none"><div class=lbl>Quota</div><div class=val id=dqv></div></div>
    <div class=fld id=drtk style="display:none"><div class=lbl>RTK Token Saver <span style="color:#4ec9b0;font-size:10px">\u2713 always on</span></div><div class=val style="font-size:10px;color:var(--ts)" id=drtkv></div></div>
    <div class=fld id=dnt style="display:none"><div class=lbl>Notes</div><div class=val id=dnv></div></div>
    <div style="font-size:10px;color:var(--ts);margin-top:8px;padding-top:8px;border-top:1px solid var(--border)" id=dtime></div>
  </div>
</div>
<div class=empty id=empty2><p>Select or create a profile</p></div>
<script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}
