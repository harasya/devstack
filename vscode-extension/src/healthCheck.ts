import * as https from "https";
import * as http from "http";
import { Profile, apiKeyOf, providerLabel } from "./types";

/**
 * Pre-launch health check: ping provider's API to verify the key works.
 * Returns true if the key is valid and the provider is reachable.
 */
export async function checkProviderHealth(profile: Profile): Promise<{ ok: boolean; error?: string }> {
  const key = apiKeyOf(profile);
  if (!key) return { ok: false, error: "No API key" };

  switch (profile.provider) {
    case "openai":
      return checkOpenAI(key);
    case "anthropic":
      return checkAnthropic(key);
    case "deepseek":
      return checkOpenAI(key); // DeepSeek uses OpenAI-compatible API
    case "google":
      return checkGoogle(key);
    case "groq":
      return checkGroq(key);
    case "together":
      return checkTogether(key);
    case "opencode-go":
      return checkOpenCodeGo(key);
    case "custom":
      return { ok: true }; // Can't auto-check custom providers
    default:
      return { ok: true }; // Assume ok for unknown
  }
}

function httpGet(url: string, headers: Record<string, string>): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    const mod = url.startsWith("https") ? https : http;
    const req = mod.get(url, { headers, timeout: 8000 }, (res) => {
      const status = res.statusCode || 0;
      // 2xx or 401 (valid key but insufficient permissions) = key is valid
      // 403, 429, etc. = key invalid or rate limited
      res.resume();
      if (status >= 200 && status < 300) resolve({ ok: true });
      else if (status === 401 || status === 403) resolve({ ok: false, error: `Invalid API key (${status})` });
      else if (status === 429) resolve({ ok: false, error: "Rate limited" });
      else resolve({ ok: false, error: `HTTP ${status}` });
    });
    req.on("error", (e) => resolve({ ok: false, error: e.message }));
    req.on("timeout", () => { req.destroy(); resolve({ ok: false, error: "Timeout" }); });
  });
}

async function checkOpenAI(key: string) {
  return httpGet("https://api.openai.com/v1/models", {
    Authorization: `Bearer ${key}`,
  });
}

async function checkAnthropic(key: string) {
  return httpGet("https://api.anthropic.com/v1/models", {
    "x-api-key": key,
    "anthropic-version": "2023-06-01",
  });
}

async function checkGroq(key: string) {
  return httpGet("https://api.groq.com/openai/v1/models", {
    Authorization: `Bearer ${key}`,
  });
}

async function checkGoogle(key: string) {
  return httpGet(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`,
    {},
  );
}

async function checkTogether(key: string) {
  return httpGet("https://api.together.xyz/v1/models", {
    Authorization: `Bearer ${key}`,
  });
}

async function checkOpenCodeGo(key: string) {
  return httpGet("https://api.opencode.ai/v1/models", {
    Authorization: `Bearer ${key}`,
  });
}

/**
 * Resolve a profile through its fallback chain.
 * Returns the first healthy profile, or the original if all fail.
 */
export async function resolveHealthyProfile(
  store: { getById(id: string): Profile | undefined },
  profile: Profile,
  fallbackIds: string[],
): Promise<{ profile: Profile; healthChecked: boolean; fallbackUsed: boolean; errors: string[] }> {
  const errors: string[] = [];

  // Check primary
  const primCheck = await checkProviderHealth(profile);
  if (primCheck.ok) {
    return { profile, healthChecked: true, fallbackUsed: false, errors: [] };
  }
  if (primCheck.error) errors.push(`${profile.name}: ${primCheck.error}`);

  // Try fallbacks
  for (const fbId of fallbackIds) {
    const fb = store.getById(fbId);
    if (!fb || fb.id === profile.id) continue;

    const fbCheck = await checkProviderHealth(fb);
    if (fbCheck.ok) {
      return { profile: fb, healthChecked: true, fallbackUsed: true, errors };
    }
    if (fbCheck.error) errors.push(`${fb.name}: ${fbCheck.error}`);
  }

  // All failed — return original anyway (user can still try)
  return { profile, healthChecked: true, fallbackUsed: false, errors };
}
