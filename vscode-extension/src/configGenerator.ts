import { Profile, providerEnvVarName, primaryModelId, apiKeyOf, customProviderNameOf, customEnvVarNameOf } from "./types";

function shellEscaped(str: string): string {
  return str.replace(/'/g, "'\\''");
}

export function buildConfigContent(profile: Profile): string {
  const modelID = primaryModelId(profile);
  if (!modelID) return JSON.stringify({});

  let providerName: string;
  if (profile.provider === "opencode-go") {
    providerName = "opencode-go";
  } else if (profile.provider === "custom") {
    providerName = customProviderNameOf(profile) || "custom";
  } else {
    providerName = profile.provider;
  }

  const config: Record<string, unknown> = {
    model: modelID,
    provider: {
      [providerName]: {
        options: { apiKey: apiKeyOf(profile) },
      },
    },
  };

  return JSON.stringify(config);
}

export function buildEnvVarCommand(profile: Profile): string[] {
  const commands: string[] = [];
  const key = apiKeyOf(profile);

  const envVar = providerEnvVarName(profile.provider);
  if (profile.provider === "custom" && customEnvVarNameOf(profile)) {
    commands.push(`export ${customEnvVarNameOf(profile)}='${shellEscaped(key)}'`);
  } else if (envVar) {
    commands.push(`export ${envVar}='${shellEscaped(key)}'`);
  }

  const configContent = buildConfigContent(profile);
  commands.push(`export OPENCODE_CONFIG_CONTENT='${shellEscaped(configContent)}'`);

  return commands;
}
