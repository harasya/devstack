import { open as shellOpen } from "@tauri-apps/plugin-shell";

export async function openUrl(url: string): Promise<void> {
  try {
    await shellOpen(url);
  } catch {
    window.open(url, "_blank");
  }
}
