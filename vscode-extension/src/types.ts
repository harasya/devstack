// Shared types — sync with Devstack src/lib/types.ts

export interface Profile {
  id: string;
  name: string;
  provider: string;
  /** snake_case field as written by Devstack desktop app */
  api_key?: string;
  apiKey?: string;
  /** @deprecated Use models[] instead */
  modelId?: string;
  /** @deprecated Use models[] instead */
  modelName?: string;
  /** snake_case field as written by Devstack desktop app */
  model_id?: string;
  models?: string[];
  baseURL?: string;
  base_url?: string;
  projectPath?: string;
  project_path?: string;
  notes?: string;
  createdAt: number;
  created_at?: number;
  lastUsed?: number;
  last_used?: number;
  customProviderName?: string;
  custom_provider_name?: string;
  customEnvVarName?: string;
  custom_env_var_name?: string;
}

/** Get apiKey regardless of snake/camel casing used by Devstack data */
export function apiKeyOf(p: Profile): string {
  return (p as any).api_key || p.apiKey || "";
}
/** Get projectPath regardless of casing */
export function projectPathOf(p: Profile): string {
  return (p as any).project_path || p.projectPath || "";
}
/** Get customEnvVarName regardless of casing */
export function customEnvVarNameOf(p: Profile): string {
  return (p as any).custom_env_var_name || p.customEnvVarName || "";
}
/** Get customProviderName regardless of casing */
export function customProviderNameOf(p: Profile): string {
  return (p as any).custom_provider_name || p.customProviderName || "";
}
/** Get lastUsed timestamp regardless of casing */
export function lastUsedOf(p: Profile): number {
  return (p as any).last_used || p.lastUsed || 0;
}
/** Get createdAt timestamp regardless of casing */
export function createdAtOf(p: Profile): number {
  return (p as any).created_at || p.createdAt || 0;
}

export const PROVIDER_OPTIONS = [
  { label: "OpenCode Go", value: "opencode-go", color: "#6366f1" },
  { label: "DeepSeek", value: "deepseek", color: "#9333ea" },
  { label: "Anthropic", value: "anthropic", color: "#d97706" },
  { label: "OpenAI", value: "openai", color: "#16a34a" },
  { label: "Google", value: "google", color: "#2563eb" },
  { label: "Groq", value: "groq", color: "#0891b2" },
  { label: "Together", value: "together", color: "#be185d" },
  { label: "Custom", value: "custom", color: "#6b7280" },
] as const;

export const PROVIDER_COLORS: Record<string, string> = Object.fromEntries(
  PROVIDER_OPTIONS.map(o => [o.value, o.color])
);

export function providerColor(provider: string): string {
  return PROVIDER_COLORS[provider] || "#6b7280";
}

export function providerLabel(provider: string): string {
  const opt = PROVIDER_OPTIONS.find(o => o.value === provider);
  return opt?.label || provider;
}

export function providerEnvVarName(provider: string): string {
  switch (provider) {
    case "anthropic": return "ANTHROPIC_API_KEY";
    case "openai": return "OPENAI_API_KEY";
    case "google": return "GOOGLE_API_KEY";
    case "deepseek": return "DEEPSEEK_API_KEY";
    case "groq": return "GROQ_API_KEY";
    case "together": return "TOGETHER_API_KEY";
    case "opencode-go": return "";
    case "custom": return "";
    default: return "";
  }
}

export function timeAgo(timestamp?: number): string {
  if (!timestamp) return "";
  const now = Date.now() / 1000;
  const diff = now - timestamp;
  if (diff < 60) return "baru";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}j`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}h`;
  return `${Math.floor(diff / 604800)}mgg`;
}

export function primaryModelId(profile: Profile): string {
  if (profile.modelId) return profile.modelId;
  if ((profile as any).model_id) return (profile as any).model_id;
  if (profile.models && profile.models.length > 0) return profile.models[0];
  return "";
}

export function primaryModelName(profile: Profile): string {
  if (profile.modelName) return profile.modelName;
  const mid = primaryModelId(profile);
  return mid.split("/").pop() || mid;
}
