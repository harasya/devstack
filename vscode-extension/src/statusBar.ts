import * as vscode from "vscode";

export class StatusBarManager {
  private item: vscode.StatusBarItem;

  constructor() {
    this.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    this.item.command = "ai-profiles.selectAndLaunch";
    this.item.tooltip = "Klik untuk pilih profile & launch opencode";
    this.item.text = "$(person) AI Profiles";
    this.item.show();
  }

  setProfile(name: string): void {
    this.item.text = `$(person) ${name}`;
  }

  clearProfile(): void {
    this.item.text = "$(person) AI Profiles";
  }

  dispose(): void {
    this.item.dispose();
  }
}
