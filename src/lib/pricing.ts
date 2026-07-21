// Shared pricing data — digunakan oleh Devstack desktop + VS Code extension

export interface ModelPrice {
  inputPrice: number;
  outputPrice: number;
  contextWindow: number;
}

const goModelPrices: Record<string, ModelPrice> = {
  "deepseek-v4-flash": { inputPrice: 0.14, outputPrice: 0.28, contextWindow: 1_000_000 },
  "deepseek-v4-pro": { inputPrice: 1.74, outputPrice: 3.48, contextWindow: 1_000_000 },
  "deepseek-chat": { inputPrice: 0.14, outputPrice: 0.28, contextWindow: 1_000_000 },
  "qwen3.7-max": { inputPrice: 2.50, outputPrice: 7.50, contextWindow: 128_000 },
  "qwen3.7-plus": { inputPrice: 0.40, outputPrice: 1.60, contextWindow: 256_000 },
  "qwen3.6-plus": { inputPrice: 0.50, outputPrice: 3.00, contextWindow: 256_000 },
  "glm-5.2": { inputPrice: 1.40, outputPrice: 4.40, contextWindow: 128_000 },
  "glm-5.1": { inputPrice: 1.40, outputPrice: 4.40, contextWindow: 128_000 },
  "kimi-k2.7-code": { inputPrice: 0.95, outputPrice: 4.00, contextWindow: 128_000 },
  "kimi-k2.6": { inputPrice: 0.95, outputPrice: 4.00, contextWindow: 128_000 },
  "kimi-k2.5": { inputPrice: 0.60, outputPrice: 2.40, contextWindow: 128_000 },
  "mimo-v2.5": { inputPrice: 0.14, outputPrice: 0.28, contextWindow: 128_000 },
  "mimo-v2.5-pro": { inputPrice: 1.74, outputPrice: 3.48, contextWindow: 128_000 },
  "minimax-m3": { inputPrice: 0.30, outputPrice: 1.20, contextWindow: 128_000 },
  "minimax-m2.7": { inputPrice: 0.30, outputPrice: 1.20, contextWindow: 128_000 },
  "gpt-5.5": { inputPrice: 1.00, outputPrice: 4.00, contextWindow: 128_000 },
  "gpt-5.4": { inputPrice: 1.00, outputPrice: 4.00, contextWindow: 128_000 },
  "gpt-5.2-code": { inputPrice: 0.50, outputPrice: 2.00, contextWindow: 128_000 },
};

const anthropicPrices: Record<string, ModelPrice> = {
  "claude-sonnet-4-6": { inputPrice: 3.00, outputPrice: 15.00, contextWindow: 200_000 },
  "claude-sonnet-4": { inputPrice: 3.00, outputPrice: 15.00, contextWindow: 200_000 },
  "claude-haiku-4-5": { inputPrice: 0.80, outputPrice: 4.00, contextWindow: 200_000 },
  "claude-opus-4": { inputPrice: 15.00, outputPrice: 75.00, contextWindow: 200_000 },
  "claude-opus-4-6": { inputPrice: 15.00, outputPrice: 75.00, contextWindow: 200_000 },
  "claude-opus-4-7": { inputPrice: 15.00, outputPrice: 75.00, contextWindow: 200_000 },
  "claude-opus-4-8": { inputPrice: 15.00, outputPrice: 75.00, contextWindow: 200_000 },
};

const openaiPrices: Record<string, ModelPrice> = {
  "gpt-4o": { inputPrice: 2.50, outputPrice: 10.00, contextWindow: 128_000 },
  "gpt-4o-mini": { inputPrice: 0.15, outputPrice: 0.60, contextWindow: 128_000 },
  "o3": { inputPrice: 10.00, outputPrice: 40.00, contextWindow: 128_000 },
  "o4-mini": { inputPrice: 1.10, outputPrice: 4.40, contextWindow: 128_000 },
};

const deepseekPrices: Record<string, ModelPrice> = {
  "deepseek-chat": { inputPrice: 0.14, outputPrice: 0.28, contextWindow: 1_000_000 },
  "deepseek-reasoner": { inputPrice: 0.55, outputPrice: 2.19, contextWindow: 128_000 },
  "deepseek-coder": { inputPrice: 0.14, outputPrice: 0.28, contextWindow: 128_000 },
};

export function getModelPrice(modelId: string): ModelPrice | undefined {
  const parts = modelId.split("/");
  const provider = parts[0];
  const model = parts.slice(1).join("/");

  if (provider === "opencode-go" && model in goModelPrices) {
    return goModelPrices[model];
  }
  if (provider === "anthropic" && model in anthropicPrices) {
    return anthropicPrices[model];
  }
  if (provider === "openai" && model in openaiPrices) {
    return openaiPrices[model];
  }
  if (provider === "deepseek" && model in deepseekPrices) {
    return deepseekPrices[model];
  }
  return undefined;
}

export function formatPrice(price: number): string {
  return `$${price.toFixed(2)}`;
}

export function modelContextLabel(ctx: number): string {
  return `${(ctx / 1000).toFixed(0)}K`;
}

export { goModelPrices, anthropicPrices, openaiPrices, deepseekPrices };
