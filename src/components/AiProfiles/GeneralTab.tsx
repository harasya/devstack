import type { OpenCodeData } from "@/lib/types";

interface Props {
  config: OpenCodeData["config"];
  updateSetting: <K extends keyof OpenCodeData["config"]>(key: K, value: OpenCodeData["config"][K]) => void;
}

export default function GeneralTab({ config, updateSetting }: Props) {
  return (
    <div className="space-y-4">
      <div>
        <label className="label">Default Agent</label>
        <input
          className="input w-full mt-1"
          value={config.default_agent ?? ""}
          onChange={(e) => updateSetting("default_agent", e.target.value || undefined)}
          placeholder="plan"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
          <span className="text-sm font-medium">LSP</span>
          <label className="toggle">
            <input
              type="checkbox"
              checked={config.lsp ?? false}
              onChange={(e) => updateSetting("lsp", e.target.checked || undefined)}
            />
            <span className="toggle-track"><span className="toggle-thumb" /></span>
          </label>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
          <span className="text-sm font-medium">Formatter</span>
          <label className="toggle">
            <input
              type="checkbox"
              checked={config.formatter ?? false}
              onChange={(e) => updateSetting("formatter", e.target.checked || undefined)}
            />
            <span className="toggle-track"><span className="toggle-thumb" /></span>
          </label>
        </div>
      </div>

      <div className="rounded-lg border border-border p-3">
        <span className="text-sm font-medium block mb-2">Compaction</span>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              className="accent-primary"
              checked={config.compaction?.auto ?? false}
              onChange={(e) => updateSetting("compaction", {
                ...config.compaction,
                auto: e.target.checked || undefined,
                prune: config.compaction?.prune,
              })}
            />
            Auto
          </label>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              className="accent-primary"
              checked={config.compaction?.prune ?? false}
              onChange={(e) => updateSetting("compaction", {
                ...config.compaction,
                auto: config.compaction?.auto,
                prune: e.target.checked || undefined,
              })}
            />
            Prune
          </label>
        </div>
      </div>

      <div className="rounded-lg border border-border p-3">
        <span className="text-sm font-medium block mb-2">Tool Output</span>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-text-secondary block mb-1">Max Lines</label>
            <input
              type="number"
              className="input w-full text-xs"
              value={config.tool_output?.max_lines ?? 500}
              onChange={(e) => updateSetting("tool_output", {
                ...config.tool_output,
                max_lines: parseInt(e.target.value) || undefined,
              })}
            />
          </div>
          <div>
            <label className="text-xs text-text-secondary block mb-1">Max Bytes</label>
            <input
              type="number"
              className="input w-full text-xs"
              value={config.tool_output?.max_bytes ?? 20000}
              onChange={(e) => updateSetting("tool_output", {
                ...config.tool_output,
                max_bytes: parseInt(e.target.value) || undefined,
              })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
