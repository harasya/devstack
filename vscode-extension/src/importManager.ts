import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { Profile } from "./types";
import { uuid } from "./utils";

const SEARCH_DIRS = [
  path.join(os.homedir(), ".local", "share", "opencode"),
  path.join(os.homedir(), ".config", "opencode"),
];

export function scanForConfigs(): Profile[] {
  const results: Profile[] = [];
  for (const dir of SEARCH_DIRS) {
    if (fs.existsSync(dir)) {
      searchDir(dir, results, 0, 3);
    }
  }
  return results;
}

function searchDir(dir: string, results: Profile[], depth: number, maxDepth: number): void {
  if (depth > maxDepth) return;
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory() && !entry.name.startsWith(".")) {
        searchDir(fullPath, results, depth + 1, maxDepth);
      } else if (entry.name === "account.json" || entry.name === "auth.json") {
        try {
          const content = fs.readFileSync(fullPath, "utf-8");
          const json = JSON.parse(content);
          const entries = Array.isArray(json) ? json : [json];
          for (const item of entries) {
            const apiKey = item.apiKey || item.api_key || item.accessToken || "";
            if (!apiKey) continue;
            if (results.some(r => r.apiKey === apiKey)) continue;

            let provider = item.provider || "custom";
            if (!provider || provider === "opencode") provider = "custom";

            results.push({
              id: uuid(),
              name: item.name || item.email || `${provider}-${apiKey.slice(0, 8)}`,
              provider,
              apiKey,
              modelId: item.model || "",
              modelName: item.model?.split("/").pop() || "",
              createdAt: Date.now(),
            });
          }
        } catch { /* skip unreadable */ }
      }
    }
  } catch { /* skip */ }
}
