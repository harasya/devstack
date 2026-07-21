import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { spawnSync } from "child_process";

export interface OpenCodeModel {
  id: string;
  providerID: string;
  name: string;
  family: string;
  status: string;
  cost: { input: number; output: number };
  limit: { context?: number; input?: number; output?: number };
  capabilities?: Record<string, any>;
}

export class ModelsService {
  private cachePath = path.join(os.homedir(), ".ai-profiles", "models-cache.json");

  async loadModels(forceRefresh = false): Promise<OpenCodeModel[]> {
    if (!forceRefresh) {
      const cached = this.loadCached();
      if (cached) return cached;
    }
    return this.fetchModels();
  }

  private loadCached(): OpenCodeModel[] | null {
    try {
      if (!fs.existsSync(this.cachePath)) return null;
      const raw = fs.readFileSync(this.cachePath, "utf-8");
      const data = JSON.parse(raw);
      if (Date.now() - data.timestamp < 3600_000) {
        return data.models;
      }
      return null;
    } catch { return null; }
  }

  private saveCached(models: OpenCodeModel[]): void {
    try {
      const dir = path.dirname(this.cachePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(this.cachePath, JSON.stringify({ models, timestamp: Date.now() }), "utf-8");
    } catch { /* ignore */ }
  }

  private opencodePath(): string {
    const candidates = [
      "/opt/homebrew/bin/opencode",
      "/usr/local/bin/opencode",
      "/usr/bin/opencode",
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) return c;
    }
    return "opencode";
  }

  private fetchModels(): Promise<OpenCodeModel[]> {
    return new Promise((resolve) => {
      const result = spawnSync(this.opencodePath(), ["models", "--verbose"], {
        encoding: "utf-8",
        timeout: 15000,
      });

      if (result.status !== 0) {
        resolve([]);
        return;
      }

      const models = this.parseModels(result.stdout);
      this.saveCached(models);
      resolve(models);
    });
  }

  parseModels(output: string): OpenCodeModel[] {
    const models: OpenCodeModel[] = [];
    const jsonMatches = output.match(/\{[\s\S]*?\n\}/g) || [];
    for (const match of jsonMatches) {
      try {
        const parsed = JSON.parse(match);
        if (parsed && parsed.id && parsed.providerID) {
          models.push(parsed);
        }
      } catch { /* skip non-json or invalid blocks */ }
    }
    return models;
  }
}

export const modelsService = new ModelsService();

// Helper functions
export function fullModelId(model: OpenCodeModel): string {
  return `${model.providerID}/${model.id}`;
}

export function modelDisplayName(model: OpenCodeModel): string {
  return model.name || model.id;
}

export function modelPriceSummary(model: OpenCodeModel): string {
  if (!model.cost) return "";
  return `In: $${model.cost.input?.toFixed(2) ?? "?"} | Out: $${model.cost.output?.toFixed(2) ?? "?"}`;
}

export function modelContextString(model: OpenCodeModel): string {
  if (!model.limit?.context) return "";
  return `${(model.limit.context / 1000).toFixed(0)}K ctx`;
}

export function modelCapabilitySummary(model: OpenCodeModel): string {
  if (!model.capabilities) return "";
  const caps = Object.entries(model.capabilities)
    .filter(([, v]) => v)
    .map(([k]) => k);
  return caps.join(", ");
}
