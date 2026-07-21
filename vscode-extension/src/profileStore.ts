import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { execSync } from "child_process";
import { Profile } from "./types";

const PROFILES_DIR = path.join(os.homedir(), ".ai-profiles");
const PROFILES_PATH = path.join(PROFILES_DIR, "profiles.json");

function defaultModelFromConfig(provider: string): string {
  try {
    const cfgPath = path.join(os.homedir(), ".config", "opencode", "opencode.jsonc");
    const txt = fs.readFileSync(cfgPath, "utf8")
      .replace(/\/\/.*$/gm, "")
      .replace(/\/\*[\s\S]*?\*\//g, "");
    const cfg = JSON.parse(txt);
    const p = cfg.provider && cfg.provider[provider];
    if (p && p.models) {
      const first = Object.keys(p.models)[0];
      if (first) return `${provider}/${first}`;
    }
  } catch { /* ignore */ }
  return "";
}

function defaultModelFromCli(provider: string): string {
  try {
    const out = execSync(`opencode models ${provider}`, { encoding: "utf8", timeout: 15000 }).toString();
    const lines = out.split("\n");
    for (const line of lines) {
      // format: provider/model  (optional name / status)
      const m = line.match(/^(\S+\/\S+)/);
      if (m) {
        if (/available/i.test(line)) return m[1];
      }
    }
    // fallback: first model-looking token
    for (const line of lines) {
      const m = line.match(/^(\S+\/\S+)/);
      if (m) return m[1];
    }
  } catch { /* ignore */ }
  return "";
}

const HARDCODED_DEFAULTS: Record<string, string> = {
  "kimi-for-coding": "kimi-for-coding/k2p7",
  "google": "google/gemini-2.5-flash",
  "deepseek": "deepseek/deepseek-chat",
  "opencode-go": "opencode-go/deepseek-v4-flash",
  "opencode-go-unu": "opencode-go-unu/deepseek-v4-flash",
  "anthropic": "anthropic/claude-opus-4-6",
  "openai": "openai/gpt-5.5",
  "groq": "groq/llama-3.3-70b",
  "together": "together/deepseek-v3",
};

function resolveModelId(profile: Profile): string {
  if ((profile as any).model_id) return (profile as any).model_id;
  if (profile.modelId) return profile.modelId;
  if (profile.models && profile.models.length > 0) return profile.models[0];
  // auto-fill from opencode config / CLI
  let m = defaultModelFromConfig(profile.provider);
  if (!m) m = defaultModelFromCli(profile.provider);
  if (!m) m = HARDCODED_DEFAULTS[profile.provider] || "";
  return m;
}

export class ProfileStore {
  private profiles: Profile[] = [];

  load(): Profile[] {
    try {
      if (!fs.existsSync(PROFILES_DIR)) {
        fs.mkdirSync(PROFILES_DIR, { recursive: true });
      }
      if (!fs.existsSync(PROFILES_PATH)) {
        this.profiles = [];
        this.save();
        return this.profiles;
      }
      const raw = fs.readFileSync(PROFILES_PATH, "utf-8");
      this.profiles = JSON.parse(raw);
      this._migrateProfiles();
      return this.profiles;
    } catch (e) {
      this.profiles = [];
      return this.profiles;
    }
  }

  private _migrateProfiles(): void {
    let changed = false;
    for (const p of this.profiles) {
      if (!p.models && p.modelId) {
        p.models = [p.modelId];
        changed = true;
      }
      if (!p.models) {
        p.models = [];
        changed = true;
      }
      // auto-fill model_id if missing (so launch picks correct model)
      const mid = resolveModelId(p);
      if (mid && !(p as any).model_id && !p.modelId) {
        (p as any).model_id = mid;
        changed = true;
      }
    }
    if (changed) this.save();
  }

  isNameUnique(name: string, excludeId?: string): boolean {
    return !this.profiles.some(p => p.name === name && p.id !== excludeId);
  }

  findProfilesWithName(name: string, excludeId?: string): Profile[] {
    return this.profiles.filter(p => p.name === name && p.id !== excludeId);
  }

  suggestUniqueName(name: string, excludeId?: string): string {
    let candidate = name;
    let counter = 2;
    while (!this.isNameUnique(candidate, excludeId)) {
      candidate = `${name} (${counter})`;
      counter++;
    }
    return candidate;
  }

  getAll(): Profile[] { return this.profiles; }

  getById(id: string): Profile | undefined {
    return this.profiles.find(p => p.id === id);
  }

  save(profiles?: Profile[]): void {
    if (profiles) this.profiles = profiles;
    try {
      if (!fs.existsSync(PROFILES_DIR)) {
        fs.mkdirSync(PROFILES_DIR, { recursive: true });
      }
      fs.writeFileSync(PROFILES_PATH, JSON.stringify(this.profiles, null, 2), "utf-8");
    } catch (e) {
      console.error("Failed to save profiles:", e);
    }
  }

  add(profile: Profile): void {
    (profile as any).created_at = Date.now();
    (profile as any).createdAt = Date.now();
    if (!this.isNameUnique(profile.name, profile.id)) {
      profile.name = this.suggestUniqueName(profile.name, profile.id);
    }
    if (!profile.models) profile.models = [];
    this.profiles.push(profile);
    this.save();
  }

  update(updated: Profile): void {
    const idx = this.profiles.findIndex(p => p.id === updated.id);
    if (idx !== -1) {
      if (!updated.models) updated.models = [];
      this.profiles[idx] = updated;
      this.save();
    }
  }

  delete(id: string): void {
    this.profiles = this.profiles.filter(p => p.id !== id);
    this.save();
  }

  markUsed(id: string): void {
    const p = this.getById(id);
    if (p) {
      (p as any).last_used = Date.now() / 1000;
      (p as any).lastUsed = Date.now() / 1000;
      this.save();
    }
  }

  get profilesPath(): string { return PROFILES_PATH; }
}
