export interface ServiceState {
  name: string;
  port: number;
  status: "running" | "stopped" | "error";
  cpu?: string;
  memory?: string;
}

export interface Project {
  id: string;
  name: string;
  path: string;
  domain: string;
  status: "running" | "stopped";
  stack: string;
  web_server: string;
  php_version: string;
  databases: string[];
  package_manager: string;
  dev_script: string;
  custom_dev_script: string;
  node_memory_mb: number;
}

export interface PortInfo {
  service: string;
  port: number;
  status: string;
}

export interface ConflictInfo {
  port: number;
  used_by: string;
}

export interface DoctorReport {
  os: string;
  arch: string;
  ram_total_gb: number;
  ram_free_gb: number;
  disk_free: string;
  podman_version: string | null;
  podman_machine: string;
  missing_deps: string[];
  port_conflicts: number[];
  dnsmasq_installed: boolean;
}

export interface LogEntry {
  timestamp: string;
  level: string;
  project: string;
  service: string;
  message: string;
}

export interface LicenseInfo {
  status: string;
  tier: string;
  expires_at: string | null;
}

export interface DbServer {
  name: string;
  type: "mysql" | "mariadb" | "mongodb";
  port: number;
  status: "running" | "stopped";
  databases: DbDatabase[];
}

export interface DbDatabase {
  name: string;
  size: string;
  tables: number;
}

export interface DbTable {
  name: string;
  rows: number;
  engine: string;
  size: string;
  collation: string;
}

export interface VpsConfig {
  host: string;
  port: number;
  user: string;
  ssh_key_path: string;
  remote_dir: string;
  docker_compose: boolean;
}

export interface Deployment {
  id: string;
  project_name: string;
  status: "idle" | "deploying" | "deployed" | "failed";
  url: string;
  last_deployed: string;
  error: string | null;
}

export interface PhpExtension {
  name: string;
  enabled: boolean;
  built_in: boolean;
  description: string;
}

export interface ResourcePoint {
  timestamp: string;
  cpu_percent: number;
  ram_gb: number;
  disk_gb: number;
}

// ========== AI Profiles ==========

export interface ModelInfo {
  id: string;
  provider_id: string;
  name: string;
  family: string;
  status: string;
  cost_input: number;
  cost_output: number;
  context: number | null;
  input_limit: number | null;
  output_limit: number | null;
}

export interface AiProfile {
  id: string;
  name: string;
  provider: string;
  api_key: string;
  model_id: string;
  model_name: string;
  base_url?: string;
  project_path?: string;
  notes?: string;
  created_at: number;
  last_used?: number;
  custom_provider_name?: string;
  custom_env_var_name?: string;
  models?: string[];
}

export interface DetectedConfig {
  id: string;
  name: string;
  provider?: string;
  provider_name: string;
  api_key: string;
  model_id?: string;
  model_name?: string;
  source: string;
  has_provider_info: boolean;
  mcp_servers: string[];
  agents: string[];
}

// ========== Secret Vault ==========

export interface VaultEntry {
  id: string;
  title: string;
  category: string;
  username?: string;
  value: string;
  notes?: string;
  tags: string[];
  created_at: number;
  updated_at: number;
}

export interface VaultStatus {
  locked: boolean;
  entry_count: number;
  last_backup?: string;
}

export interface VaultExport {
  version: number;
  entries: VaultEntry[];
  exported_at: number;
}

export const VAULT_CATEGORIES: { value: string; label: string; icon: string }[] = [
  { value: "ssh_key", label: "SSH Key", icon: "key" },
  { value: "gitlab_token", label: "GitLab Token", icon: "gitBranch" },
  { value: "pat", label: "PAT", icon: "lockKeyhole" },
  { value: "env_var", label: "Environment Variable", icon: "globe" },
  { value: "database_password", label: "Database Password", icon: "database" },
  { value: "note", label: "Note", icon: "fileText" },
];

export const PROVIDER_OPTIONS: { value: string; label: string }[] = [
  { value: "opencode-go", label: "OpenCode Go" },
  { value: "deepseek", label: "DeepSeek" },
  { value: "anthropic", label: "Anthropic" },
  { value: "openai", label: "OpenAI" },
  { value: "google", label: "Google" },
  { value: "groq", label: "Groq" },
  { value: "together", label: "Together" },
  { value: "custom", label: "Custom" },
];

export interface MutagenStatus {
  installed: boolean;
  version: string;
  sessions: { label: string; status: string; alpha: string; beta: string }[];
}

export interface DevstackStatus {
  vm_running: boolean;
  vm_ram_used: number;
  vm_ram_total: number;
  services: ServiceInfo[];
}

export interface ServiceInfo {
  name: string;
  running: boolean;
  port: number;
}

// ========== OpenCode Config Editor ==========

export interface OpenCodeSettings {
  default_agent?: string;
  lsp?: boolean;
  formatter?: boolean;
  compaction?: { auto?: boolean; prune?: boolean };
  tool_output?: { max_lines?: number; max_bytes?: number };
}

export interface ProviderConfig {
  name?: string;
  npm?: string;
  options?: { baseURL?: string };
  models?: Record<string, { name?: string }>;
}

export interface McpConfigEntry {
  type: "local" | "remote";
  command?: string[];
  url?: string;
  enabled?: boolean;
  env?: Record<string, string>;
}

export interface OpenCodeConfig {
  $schema?: string;
  default_agent?: string;
  lsp?: boolean;
  formatter?: boolean;
  compaction?: { auto?: boolean; prune?: boolean };
  tool_output?: { max_lines?: number; max_bytes?: number };
  provider?: Record<string, ProviderConfig>;
  mcp?: Record<string, McpConfigEntry>;
}

export interface AuthEntry {
  type: string;
  key: string;
}

export interface OpenCodeData {
  config: OpenCodeConfig;
  auth: Record<string, AuthEntry>;
}
