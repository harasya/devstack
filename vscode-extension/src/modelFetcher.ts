import * as https from "https";

export interface FetchedModel {
  id: string;
  fullId: string;
  name?: string;
}

interface ProviderApiConfig {
  hostname: string;
  path: string;
  auth: "bearer" | "x-api-key" | "query";
  extraHeaders?: Record<string, string>;
  transform: (data: any) => { id: string; name?: string }[];
}

const PROVIDER_API: Record<string, ProviderApiConfig> = {
  openai: {
    hostname: "api.openai.com",
    path: "/v1/models",
    auth: "bearer",
    transform: (data) =>
      (data.data || []).map((m: any) => ({ id: m.id, name: m.id })),
  },
  anthropic: {
    hostname: "api.anthropic.com",
    path: "/v1/models",
    auth: "x-api-key",
    extraHeaders: { "anthropic-version": "2023-06-01" },
    transform: (data) =>
      (data.data || []).map((m: any) => ({
        id: m.id,
        name: m.display_name || m.id,
      })),
  },
  google: {
    hostname: "generativelanguage.googleapis.com",
    path: "/v1/models",
    auth: "query",
    transform: (data) =>
      (data.models || []).map((m: any) => {
        const id = m.name.replace("models/", "");
        return { id, name: m.displayName || id };
      }),
  },
  deepseek: {
    hostname: "api.deepseek.com",
    path: "/v1/models",
    auth: "bearer",
    transform: (data) =>
      (data.data || []).map((m: any) => ({ id: m.id, name: m.id })),
  },
  groq: {
    hostname: "api.groq.com",
    path: "/openai/v1/models",
    auth: "bearer",
    transform: (data) =>
      (data.data || []).map((m: any) => ({
        id: m.id,
        name: m.id,
      })),
  },
  together: {
    hostname: "api.together.xyz",
    path: "/v1/models",
    auth: "bearer",
    transform: (data) =>
      (data.data || []).map((m: any) => ({
        id: m.id,
        name: m.id,
      })),
  },
};

/**
 * Fetch available models from a provider's API.
 * Returns empty array on any error (network, auth, unknown provider, etc).
 */
export function fetchProviderModels(
  provider: string,
  apiKey: string
): Promise<FetchedModel[]> {
  const config = PROVIDER_API[provider];
  if (!config || !apiKey) {
    return Promise.resolve([]);
  }

  return new Promise<FetchedModel[]>((resolve) => {
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...config.extraHeaders,
    };

    let path = config.path;

    if (config.auth === "bearer") {
      headers["Authorization"] = `Bearer ${apiKey}`;
    } else if (config.auth === "x-api-key") {
      headers["x-api-key"] = apiKey;
    } else if (config.auth === "query") {
      path = `${config.path}?key=${encodeURIComponent(apiKey)}`;
    }

    const options: https.RequestOptions = {
      hostname: config.hostname,
      path,
      method: "GET",
      timeout: 10_000,
      headers,
    };

    const req = https.request(options, (res) => {
      let body = "";
      res.on("data", (chunk: string) => {
        body += chunk;
      });
      res.on("end", () => {
        try {
          const parsed = JSON.parse(body);
          const raw = config.transform(parsed);
          resolve(
            raw.map((m) => ({
              id: m.id,
              fullId: `${provider}/${m.id}`,
              name: m.name || m.id,
            }))
          );
        } catch {
          resolve([]);
        }
      });
    });

    req.on("error", () => resolve([]));
    req.on("timeout", () => {
      req.destroy();
      resolve([]);
    });
    req.end();
  });
}
