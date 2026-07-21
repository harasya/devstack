import * as vscode from "vscode";
import { ProfileStore } from "./profileStore";
import { Profile, providerColor } from "./types";
import { getModelPrice } from "./pricing";

class ProfileTreeItem extends vscode.TreeItem {
  constructor(public profile: Profile, label: string) {
    super(label, vscode.TreeItemCollapsibleState.None);
    const models = profile.models || (profile.modelId ? [profile.modelId] : []);
    const primaryModel = models[0] || profile.modelId || "";
    const price = getModelPrice(primaryModel);
    const ctx = price ? `${(price.contextWindow / 1000).toFixed(0)}K` : "";
    this.tooltip = `${profile.name}\n${primaryModel}\n${profile.provider}\nIn: ${price ? "$" + price.inputPrice.toFixed(2) : "?"} | Out: ${price ? "$" + price.outputPrice.toFixed(2) : "?"}\nContext: ${ctx || "?"}`;
    this.description = `${primaryModel.split("/").pop() || ""} ${ctx ? "• " + ctx : ""}`;
    this.iconPath = new vscode.ThemeIcon("symbol-field");
    this.contextValue = "aiProfile";
    this.command = {
      command: "ai-profiles.launchProfile",
      title: "Launch",
      arguments: [profile.id],
    };
  }
}

export class ProfileTreeProvider implements vscode.TreeDataProvider<ProfileTreeItem> {
  private _onDidChangeTreeData = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  constructor(private store: ProfileStore) {}

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: ProfileTreeItem): vscode.TreeItem {
    return element;
  }

  getChildren(): ProfileTreeItem[] {
    const profiles = this.store.getAll();
    profiles.sort((a, b) => {
      if (a.lastUsed && b.lastUsed) return b.lastUsed - a.lastUsed;
      if (a.lastUsed) return -1;
      if (b.lastUsed) return 1;
      return 0;
    });

    // Handle duplicate names
    const nameCount = new Map<string, number>();
    for (const p of profiles) {
      nameCount.set(p.name, (nameCount.get(p.name) || 0) + 1);
    }

    return profiles.map(p => {
      let label = p.name;
      if ((nameCount.get(p.name) || 0) > 1) {
        const models = p.models || (p.modelId ? [p.modelId] : []);
        label = `${p.name} • ${models[0]?.split("/").pop() || p.provider}`;
      }
      return new ProfileTreeItem(p, label);
    });
  }
}
