# Devstack — Component Specifications

## Overview

All components use Tailwind CSS v4 classes with the design system defined in `src/styles/index.css`. No inline styles. All components are functional with TypeScript.

---

## Layout Components

### Sidebar (`src/components/Layout/Sidebar.tsx`)

**Purpose:** Main navigation with VM status and service count.

**Props:** None (uses `useStore` hook)

**State:**
- `currentPage` — from `useWindowState` hook
- `vmRunning`, `vmRamUsed`, `vmRamTotal` — from store

**Render:**
```tsx
<aside className="w-60 bg-sidebar border-r border-border flex flex-col">
  {/* Logo */}
  <div className="p-4 flex items-center gap-2">
    <div className="app-logo">D</div>
    <span className="font-semibold">Devstack</span>
  </div>

  {/* Navigation */}
  <nav className="flex-1 p-2 space-y-1">
    <button className="nav-item nav-item-active">Dashboard</button>
    <button className="nav-item">Projects</button>
    <button className="nav-item">Databases</button>
    <button className="nav-item">Deploy</button>
    <button className="nav-item">Settings</button>
    <button className="nav-item">Logs</button>
  </nav>

  {/* VM Status */}
  <div className="p-4 border-t border-border">
    <div className="flex items-center gap-2">
      <div className={`w-2 h-2 rounded-full ${vmRunning ? 'bg-success' : 'bg-error'}`} />
      <span className="text-xs text-secondary">
        VM {vmRunning ? 'Running' : 'Stopped'}
      </span>
    </div>
    <div className="text-xs text-secondary mt-1">
      Services: {services.length}
    </div>
  </div>
</aside>
```

**Handlers:**
- `onClick` — sets `currentPage` via `useWindowState`

---

### TerminalPanel (`src/components/Layout/TerminalPanel.tsx`)

**Purpose:** Multi-tab terminal with shell integration.

**Props:** None (uses `useStore` + `useKeyboardShortcuts`)

**State:**
- `tabs: { id: string; title: string; output: string[] }[]`
- `activeTab: string`
- `isOpen: boolean` — toggled via `Ctrl+J`

**Render:**
```tsx
<div className={`fixed bottom-0 left-60 right-0 h-2/5 bg-terminal-bg border-t border-terminal-border ${isOpen ? '' : 'hidden'}`}>
  {/* Tab Bar */}
  <div className="flex items-center gap-1 p-1 bg-terminal-header border-b border-terminal-border">
    {tabs.map(tab => (
      <button
        key={tab.id}
        className={`px-3 py-1 text-xs rounded ${activeTab === tab.id ? 'bg-terminal-border text-terminal-bright' : 'text-terminal-muted'}`}
      >
        {tab.title}
      </button>
    ))}
    <button className="px-2 py-1 text-xs text-terminal-muted hover:text-terminal-bright">+</button>
  </div>

  {/* Terminal Content */}
  <div className="p-2 font-mono text-xs text-terminal-text overflow-auto h-full">
    {activeTabContent.map(line => (
      <div key={line.id}>{line.text}</div>
    ))}
    <input
      className="bg-transparent border-none outline-none text-terminal-bright w-full"
      placeholder="Type a command..."
    />
  </div>
</div>
```

**Handlers:**
- `+` button — creates new tab
- `Ctrl+J` — toggles panel visibility
- Enter — executes command via `tauri-plugin-shell`

---

## Dashboard Components

### ServiceCard (`src/components/Dashboard/ServiceCard.tsx`)

**Purpose:** Display service status with start/stop controls.

**Props:**
```typescript
interface ServiceCardProps {
  service: ServiceState;
  onStart: () => void;
  onStop: () => void;
  onRestart: () => void;
}
```

**Render:**
```tsx
<div className="card card-interactive p-4">
  <div className="flex items-center justify-between mb-3">
    <div className="flex items-center gap-2">
      <div className={`w-2 h-2 rounded-full ${service.status === 'running' ? 'bg-success' : 'bg-error'}`} />
      <span className="font-medium">{service.name}</span>
    </div>
    <span className={`badge ${service.status === 'running' ? 'badge-success' : 'badge-error'}`}>
      {service.status}
    </span>
  </div>

  <div className="text-xs text-secondary mb-3">
    Port: {service.port}
    {service.cpu && <span className="ml-2">CPU: {service.cpu}</span>}
    {service.memory && <span className="ml-2">RAM: {service.memory}</span>}
  </div>

  <div className="flex gap-2">
    {service.status === 'stopped' ? (
      <button className="btn btn-success flex-1" onClick={onStart}>Start</button>
    ) : (
      <button className="btn btn-danger flex-1" onClick={onStop}>Stop</button>
    )}
    <button className="btn" onClick={onRestart}>Restart</button>
  </div>
</div>
```

---

### ResourceChart (`src/components/Dashboard/ResourceChart.tsx`)

**Purpose:** Display CPU/RAM/Disk usage over time using Recharts.

**Props:**
```typescript
interface ResourceChartProps {
  data: ResourcePoint[];
}
```

**Render:**
```tsx
<div className="card p-4">
  <h3 className="section-title mb-3">Resource Usage</h3>
  <ResponsiveContainer width="100%" height={200}>
    <LineChart data={data}>
      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
      <XAxis dataKey="timestamp" stroke="var(--color-text-secondary)" fontSize={11} />
      <YAxis stroke="var(--color-text-secondary)" fontSize={11} />
      <Tooltip
        contentStyle={{
          backgroundColor: 'var(--color-card)',
          border: '1px solid var(--color-border)',
          borderRadius: '0.5rem',
        }}
      />
      <Line type="monotone" dataKey="cpu_percent" stroke="var(--color-primary)" name="CPU %" />
      <Line type="monotone" dataKey="ram_gb" stroke="var(--color-success)" name="RAM GB" />
      <Line type="monotone" dataKey="disk_gb" stroke="var(--color-warning)" name="Disk GB" />
    </LineChart>
  </ResponsiveContainer>
</div>
```

---

## Project Components

### ProjectCard (`src/components/Projects/ProjectCard.tsx`)

**Purpose:** Display project with action buttons.

**Props:**
```typescript
interface ProjectCardProps {
  project: Project;
  onStart: () => void;
  onStop: () => void;
  onRestart: () => void;
  onRemove: () => void;
}
```

**Render:**
```tsx
<div className="card card-interactive p-4">
  <div className="flex items-center justify-between mb-2">
    <div className="flex items-center gap-2">
      <div className={`w-2 h-2 rounded-full ${project.status === 'running' ? 'bg-success' : 'bg-error'}`} />
      <span className="font-medium">{project.name}</span>
    </div>
    <span className={`badge ${project.status === 'running' ? 'badge-success' : 'badge-error'}`}>
      {project.status}
    </span>
  </div>

  <div className="text-xs text-secondary mb-1">{project.domain}</div>
  <div className="text-xs text-secondary mb-3">{project.stack}</div>

  <div className="flex gap-2">
    {project.status === 'stopped' ? (
      <button className="btn btn-success flex-1" onClick={onStart}>Start</button>
    ) : (
      <button className="btn btn-danger flex-1" onClick={onStop}>Stop</button>
    )}
    <button className="btn" onClick={onRestart}>Restart</button>
    <button className="btn btn-ghost" onClick={onRemove}>Remove</button>
  </div>
</div>
```

---

### AddProjectModal (`src/components/Projects/AddProjectModal.tsx`)

**Purpose:** Modal for adding projects via local folder, Git URL, or template.

**Props:**
```typescript
interface AddProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (path: string, name: string) => void;
}
```

**State:**
- `activeTab: 'local' | 'git' | 'template'`
- `path: string`
- `name: string`
- `gitUrl: string`
- `selectedTemplate: string`

**Render:**
```tsx
<div className="modal-overlay" onClick={onClose}>
  <div className="modal p-6 w-96" onClick={e => e.stopPropagation()}>
    <div className="flex items-center justify-between mb-4">
      <h2 className="page-title">Add Project</h2>
      <button className="btn btn-ghost" onClick={onClose}>✕</button>
    </div>

    {/* Tabs */}
    <div className="segmented mb-4">
      <button data-active={activeTab === 'local'} onClick={() => setActiveTab('local')}>Local folder</button>
      <button data-active={activeTab === 'git'} onClick={() => setActiveTab('git')}>Git URL</button>
      <button data-active={activeTab === 'template'} onClick={() => setActiveTab('template')}>Template</button>
    </div>

    {/* Local Tab */}
    {activeTab === 'local' && (
      <div className="space-y-3">
        <div>
          <label className="label">Project Path</label>
          <div className="flex gap-2">
            <input className="input flex-1" value={path} onChange={e => setPath(e.target.value)} placeholder="/path/to/project" />
            <button className="btn" onClick={openFolderPicker}>Browse</button>
          </div>
        </div>
        <div>
          <label className="label">Project Name</label>
          <input className="input w-full" value={name} onChange={e => setName(e.target.value)} placeholder="my-project" />
        </div>
      </div>
    )}

    {/* Git Tab */}
    {activeTab === 'git' && (
      <div className="space-y-3">
        <div>
          <label className="label">Git URL</label>
          <input className="input w-full" value={gitUrl} onChange={e => setGitUrl(e.target.value)} placeholder="https://github.com/user/repo.git" />
        </div>
        <div>
          <label className="label">Project Name</label>
          <input className="input w-full" value={name} onChange={e => setName(e.target.value)} placeholder="my-project" />
        </div>
      </div>
    )}

    {/* Template Tab */}
    {activeTab === 'template' && (
      <div className="space-y-3">
        <div>
          <label className="label">Template</label>
          <div className="grid grid-cols-3 gap-2">
            {['Laravel', 'WordPress', 'Next.js'].map(t => (
              <button
                key={t}
                className={`card card-interactive p-3 text-center ${selectedTemplate === t ? 'border-primary' : ''}`}
                onClick={() => setSelectedTemplate(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Project Name</label>
          <input className="input w-full" value={name} onChange={e => setName(e.target.value)} placeholder="my-project" />
        </div>
        <div>
          <label className="label">Output Path</label>
          <div className="flex gap-2">
            <input className="input flex-1" value={path} onChange={e => setPath(e.target.value)} placeholder="~/Devstack/projects" />
            <button className="btn" onClick={openFolderPicker}>Browse</button>
          </div>
        </div>
      </div>
    )}

    <div className="flex gap-2 mt-6">
      <button className="btn btn-primary flex-1" onClick={handleAdd}>Add Project</button>
      <button className="btn" onClick={onClose}>Cancel</button>
    </div>
  </div>
</div>
```

**Handlers:**
- `openFolderPicker` — uses `tauri-plugin-dialog` to open native folder picker
- `handleAdd` — validates and calls `onAdd` or `scaffoldProject`

---

## Common Components

### ConfirmDialog (`src/components/Common/ConfirmDialog.tsx`)

**Purpose:** Reusable confirmation dialog.

**Props:**
```typescript
interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}
```

**Render:**
```tsx
<div className="modal-overlay" onClick={onCancel}>
  <div className="modal p-6 w-80" onClick={e => e.stopPropagation()}>
    <h3 className="page-title mb-2">{title}</h3>
    <p className="text-sm text-secondary mb-6">{message}</p>
    <div className="flex gap-2">
      <button className="btn btn-danger flex-1" onClick={onConfirm}>Confirm</button>
      <button className="btn flex-1" onClick={onCancel}>Cancel</button>
    </div>
  </div>
</div>
```

---

### ToastContainer (`src/components/Common/ToastContainer.tsx`)

**Purpose:** Display toast notifications.

**Props:** None (uses `useToast` hook)

**Render:**
```tsx
<div className="fixed top-4 right-4 z-50 space-y-2">
  {toasts.map(toast => (
    <div
      key={toast.id}
      className={`card p-3 min-w-64 animate-toast-in ${
        toast.type === 'success' ? 'border-success' :
        toast.type === 'error' ? 'border-error' : 'border-primary'
      }`}
    >
      <div className="flex items-start gap-2">
        <span className={`text-sm ${
          toast.type === 'success' ? 'text-success' :
          toast.type === 'error' ? 'text-error' : 'text-primary'
        }`}>
          {toast.type === 'success' ? '✓' : toast.type === 'error' ? '✕' : 'ℹ'}
        </span>
        <div>
          <div className="text-sm font-medium">{toast.title}</div>
          {toast.message && <div className="text-xs text-secondary mt-1">{toast.message}</div>}
        </div>
      </div>
    </div>
  ))}
</div>
```

---

### Spinner (`src/components/Common/Spinner.tsx`)

**Purpose:** Loading indicator.

**Props:**
```typescript
interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
}
```

**Render:**
```tsx
<div className={`animate-spin rounded-full border-2 border-primary border-t-transparent ${
  size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-8 h-8' : 'w-6 h-6'
}`} />
```

---

## Page Components

### Dashboard (`src/pages/Dashboard.tsx`)

**Purpose:** Main dashboard with services, quick actions, resources, and logs.

**Hooks:**
- `useStore` — services, logs, fetchServices
- `useEffect` — fetchServices on mount

**Render:**
```tsx
<div className="p-6 space-y-6">
  {/* Header */}
  <div>
    <h1 className="page-title">Dashboard</h1>
    <p className="page-subtitle">Manage your local development environment</p>
  </div>

  {/* Quick Actions */}
  <div className="flex gap-2">
    <button className="btn btn-primary" onClick={startAll}>Start All</button>
    <button className="btn btn-danger" onClick={stopAll}>Stop All</button>
    <button className="btn" onClick={restartAll}>Restart All</button>
    <button className="btn" onClick={() => openUrl('http://localhost:8082')}>phpMyAdmin</button>
    <button className="btn" onClick={() => openUrl('http://localhost:8025')}>Mailpit</button>
  </div>

  {/* Services Grid */}
  <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
    {services.map(service => (
      <ServiceCard
        key={service.name}
        service={service}
        onStart={() => startService(service.name)}
        onStop={() => stopService(service.name)}
        onRestart={() => restartService(service.name)}
      />
    ))}
  </div>

  {/* Resources */}
  <ResourceChart data={resourceHistory} />

  {/* Recent Logs */}
  <div className="card p-4">
    <h3 className="section-title mb-3">Recent Logs</h3>
    <div className="space-y-1">
      {logs.slice(-10).map(log => (
        <div key={log.timestamp} className="text-xs flex gap-2">
          <span className="text-secondary">{log.timestamp}</span>
          <span className={`badge ${
            log.level === 'error' ? 'badge-error' :
            log.level === 'warn' ? 'badge-warning' :
            log.level === 'query' ? 'badge-primary' : 'badge-muted'
          }`}>
            {log.level}
          </span>
          <span>{log.message}</span>
        </div>
      ))}
    </div>
  </div>
</div>
```

---

### ProjectsPage (`src/pages/ProjectsPage.tsx`)

**Purpose:** Manage projects with add/remove functionality.

**State:**
- `isAddModalOpen: boolean`

**Hooks:**
- `useStore` — projects, addProject, removeProject

**Render:**
```tsx
<div className="p-6">
  <div className="flex items-center justify-between mb-6">
    <div>
      <h1 className="page-title">Projects</h1>
      <p className="page-subtitle">Manage your local projects</p>
    </div>
    <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
      Add Project
    </button>
  </div>

  {projects.length === 0 ? (
    <div className="empty-state">
      <div className="text-4xl mb-4">📁</div>
      <div className="text-lg font-medium mb-2">No projects yet</div>
      <div className="text-sm text-secondary mb-4">Add a project to get started</div>
      <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
        Add Project
      </button>
    </div>
  ) : (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {projects.map(project => (
        <ProjectCard
          key={project.id}
          project={project}
          onStart={() => startProject(project.id)}
          onStop={() => stopProject(project.id)}
          onRestart={() => restartProject(project.id)}
          onRemove={() => showConfirm('Remove Project', `Remove ${project.name}?`, () => removeProject(project.id))}
        />
      ))}
    </div>
  )}

  <AddProjectModal
    isOpen={isAddModalOpen}
    onClose={() => setIsAddModalOpen(false)}
    onAdd={addProject}
  />
</div>
```

---

### DatabasePage (`src/pages/DatabasePage.tsx`)

**Purpose:** Browse databases and run queries.

**State:**
- `selectedServer: string | null`
- `selectedDatabase: string | null`
- `query: string`
- `queryResult: { columns: string[]; rows: string[][] } | null`

**Render:**
```tsx
<div className="p-6">
  <h1 className="page-title mb-6">Databases</h1>

  <div className="grid grid-cols-3 gap-4">
    {/* Server List */}
    <div className="card p-4">
      <h3 className="section-title mb-3">Servers</h3>
      <div className="space-y-2">
        {dbServers.map(server => (
          <button
            key={server.name}
            className={`nav-item w-full ${selectedServer === server.name ? 'nav-item-active' : ''}`}
            onClick={() => setSelectedServer(server.name)}
          >
            <div className={`w-2 h-2 rounded-full ${server.status === 'running' ? 'bg-success' : 'bg-error'}`} />
            <span>{server.name}</span>
            <span className="text-xs text-secondary ml-auto">:{server.port}</span>
          </button>
        ))}
      </div>
    </div>

    {/* Database List */}
    <div className="card p-4">
      <h3 className="section-title mb-3">Databases</h3>
      {selectedServer ? (
        <div className="space-y-2">
          {selectedServerData?.databases.map(db => (
            <button
              key={db.name}
              className={`nav-item w-full ${selectedDatabase === db.name ? 'nav-item-active' : ''}`}
              onClick={() => setSelectedDatabase(db.name)}
            >
              <span>{db.name}</span>
              <span className="text-xs text-secondary ml-auto">{db.size}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="empty-state">Select a server</div>
      )}
    </div>

    {/* Query Runner */}
    <div className="card p-4">
      <h3 className="section-title mb-3">Query</h3>
      <textarea
        className="input w-full h-24 font-mono text-xs"
        value={query}
        onChange={e => setQuery(e.target.value)}
        placeholder="SELECT * FROM users LIMIT 10"
      />
      <button className="btn btn-primary mt-2" onClick={runQuery}>Run</button>

      {queryResult && (
        <div className="mt-4 overflow-auto max-h-48">
          <table className="w-full text-xs">
            <thead>
              <tr>
                {queryResult.columns.map(col => (
                  <th key={col} className="text-left p-1 border-b border-border">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {queryResult.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j} className="p-1 border-b border-border">{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  </div>
</div>
```

---

### DeployPage (`src/pages/DeployPage.tsx`)

**Purpose:** Configure VPS and deploy projects.

**State:**
- `vpsConfig: VpsConfig`
- `deploying: Record<string, boolean>`

**Render:**
```tsx
<div className="p-6 space-y-6">
  <h1 className="page-title">Deploy to VPS</h1>

  {/* VPS Config */}
  <div className="card p-4">
    <h3 className="section-title mb-4">VPS Configuration</h3>
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="label">Host</label>
        <input className="input w-full" value={vpsConfig.host} onChange={e => setVpsConfig({...vpsConfig, host: e.target.value})} placeholder="192.168.1.1" />
      </div>
      <div>
        <label className="label">Port</label>
        <input className="input w-full" type="number" value={vpsConfig.port} onChange={e => setVpsConfig({...vpsConfig, port: parseInt(e.target.value)})} />
      </div>
      <div>
        <label className="label">User</label>
        <input className="input w-full" value={vpsConfig.user} onChange={e => setVpsConfig({...vpsConfig, user: e.target.value})} placeholder="root" />
      </div>
      <div>
        <label className="label">SSH Key Path</label>
        <div className="flex gap-2">
          <input className="input flex-1" value={vpsConfig.ssh_key_path} onChange={e => setVpsConfig({...vpsConfig, ssh_key_path: e.target.value})} placeholder="~/.ssh/id_rsa" />
          <button className="btn" onClick={openKeyPicker}>Browse</button>
        </div>
      </div>
      <div className="col-span-2">
        <label className="label">Remote Directory</label>
        <input className="input w-full" value={vpsConfig.remote_dir} onChange={e => setVpsConfig({...vpsConfig, remote_dir: e.target.value})} placeholder="/opt/devstack" />
      </div>
    </div>
    <div className="flex gap-2 mt-4">
      <button className="btn btn-primary" onClick={saveVpsConfig}>Save Config</button>
      <button className="btn" onClick={testVpsConnection}>Test Connection</button>
    </div>
  </div>

  {/* Projects */}
  <div className="card p-4">
    <h3 className="section-title mb-4">Projects</h3>
    <div className="space-y-3">
      {projects.map(project => (
        <div key={project.id} className="flex items-center justify-between p-3 rounded-lg border border-border">
          <div>
            <div className="font-medium">{project.name}</div>
            <div className="text-xs text-secondary">{project.domain}</div>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => deployProject(project.id, project.name, project.path)}
            disabled={deploying[project.id]}
          >
            {deploying[project.id] ? <Spinner size="sm" /> : 'Deploy'}
          </button>
        </div>
      ))}
    </div>
  </div>

  {/* Deployment History */}
  <div className="card p-4">
    <h3 className="section-title mb-4">Deployment History</h3>
    {deployments.length === 0 ? (
      <div className="empty-state">No deployments yet</div>
    ) : (
      <div className="space-y-2">
        {deployments.map(deployment => (
          <div key={deployment.id} className="flex items-center justify-between p-2 rounded border border-border">
            <div>
              <div className="font-medium">{deployment.project_name}</div>
              <div className="text-xs text-secondary">{deployment.last_deployed}</div>
            </div>
            <span className={`badge ${
              deployment.status === 'deployed' ? 'badge-success' :
              deployment.status === 'failed' ? 'badge-error' : 'badge-warning'
            }`}>
              {deployment.status}
            </span>
          </div>
        ))}
      </div>
    )}
  </div>
</div>
```

---

### SettingsPage (`src/pages/SettingsPage.tsx`)

**Purpose:** All configuration in collapsible sections.

**Sections:**
- ▼ System — Doctor, install, uninstall
- ▼ Appearance — Theme selector (light/dark/system)
- ▼ Ports — Configure service ports
- ▼ DNS — Setup/remove dnsmasq
- ▼ SSL — mkcert CA, per-project HTTPS
- ▼ Mutagen — Install, sync status
- ▼ Updates — Auto-updater
- ▼ PHP Extensions — Toggle extensions
- ▼ License — Validate license key
- ▼ Advanced — Advanced options

**Render:**
```tsx
<div className="p-6">
  <h1 className="page-title mb-6">Settings</h1>

  <div className="space-y-4">
    {/* System */}
    <div className="card p-4">
      <button className="flex items-center gap-2 w-full text-left" onClick={() => toggleSection('system')}>
        <span className="section-title">▼ System</span>
      </button>
      {expandedSections.system && (
        <div className="mt-4 space-y-3">
          <button className="btn" onClick={runDoctor}>Run Doctor</button>
          <button className="btn" onClick={install}>Install Dependencies</button>
          <button className="btn btn-danger" onClick={uninstall}>Uninstall</button>
        </div>
      )}
    </div>

    {/* Appearance */}
    <div className="card p-4">
      <button className="flex items-center gap-2 w-full text-left" onClick={() => toggleSection('appearance')}>
        <span className="section-title">▼ Appearance</span>
      </button>
      {expandedSections.appearance && (
        <div className="mt-4">
          <label className="label">Theme</label>
          <select className="select w-full" value={theme} onChange={e => setTheme(e.target.value)}>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="system">System</option>
          </select>
        </div>
      )}
    </div>

    {/* ... more sections ... */}
  </div>
</div>
```

---

### LogsPage (`src/pages/LogsPage.tsx`)

**Purpose:** Realtime log viewer with filtering.

**State:**
- `filter: 'all' | 'info' | 'warn' | 'error' | 'query' | 'request'`
- `search: string`
- `isPaused: boolean`

**Hooks:**
- `useLogStream` — realtime logs
- `useStore` — logs, clearLogs

**Render:**
```tsx
<div className="p-6">
  <div className="flex items-center justify-between mb-4">
    <h1 className="page-title">Logs</h1>
    <div className="flex gap-2">
      <button className="btn" onClick={isPaused ? resumeStream : pauseStream}>
        {isPaused ? 'Resume' : 'Pause'}
      </button>
      <button className="btn btn-danger" onClick={clearLogs}>Clear</button>
    </div>
  </div>

  {/* Filters */}
  <div className="flex gap-2 mb-4">
    <select className="select" value={filter} onChange={e => setFilter(e.target.value)}>
      <option value="all">All Levels</option>
      <option value="info">Info</option>
      <option value="warn">Warning</option>
      <option value="error">Error</option>
      <option value="query">Query</option>
      <option value="request">Request</option>
    </select>
    <input
      className="input flex-1"
      placeholder="Search logs..."
      value={search}
      onChange={e => setSearch(e.target.value)}
    />
  </div>

  {/* Log Entries */}
  <div className="card p-4 h-96 overflow-auto font-mono text-xs">
    {filteredLogs.map(log => (
      <div key={log.timestamp} className="flex gap-2 py-1 border-b border-border">
        <span className="text-secondary">{log.timestamp}</span>
        <span className={`badge ${
          log.level === 'error' ? 'badge-error' :
          log.level === 'warn' ? 'badge-warning' :
          log.level === 'query' ? 'badge-primary' :
          log.level === 'request' ? 'badge-success' : 'badge-muted'
        }`}>
          {log.level}
        </span>
        <span className="text-secondary">{log.project}</span>
        <span className="text-secondary">{log.service}</span>
        <span className="flex-1">{log.message}</span>
      </div>
    ))}
    <div ref={logsEndRef} />
  </div>

  <div className="text-xs text-secondary mt-2">
    {filteredLogs.length} entries {isPaused ? '(paused)' : '(live)'}
  </div>
</div>
```

---

## Hooks

### useKeyboardShortcuts (`src/hooks/useKeyboardShortcuts.ts`)

```typescript
export function useKeyboardShortcuts() {
  const { setPage } = useWindowState();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCmd = e.metaKey || e.ctrlKey;

      if (isCmd && e.key === '1') { e.preventDefault(); setPage('dashboard'); }
      if (isCmd && e.key === '2') { e.preventDefault(); setPage('projects'); }
      if (isCmd && e.key === '3') { e.preventDefault(); setPage('databases'); }
      if (isCmd && e.key === '4') { e.preventDefault(); setPage('deploy'); }
      if (isCmd && e.key === '5') { e.preventDefault(); setPage('settings'); }
      if (isCmd && e.key === '6') { e.preventDefault(); setPage('logs'); }
      if (isCmd && e.key === ',') { e.preventDefault(); setPage('settings'); }
      if (isCmd && e.key === 'j') { e.preventDefault(); toggleTerminal(); }
      if (e.key === 'Escape') { setPage('dashboard'); }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
```

### useLogStream (`src/hooks/useLogStream.ts`)

```typescript
export function useLogStream() {
  const { addLog } = useStore();
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    let unlisten: (() => void) | undefined;

    const setup = async () => {
      unlisten = await listen<LogEntry>('log-entry', (event) => {
        if (!isPaused) {
          addLog(event.payload);
        }
      });
      await invoke('start_log_streaming');
    };

    setup();

    return () => {
      unlisten?.();
      invoke('stop_log_streaming');
    };
  }, [isPaused]);

  return { isPaused, setIsPaused };
}
```

### useWindowState (`src/hooks/useWindowState.ts`)

```typescript
export function useWindowState() {
  const [page, setPage] = useState<string>(() => {
    return localStorage.getItem('devstack-page') || 'dashboard';
  });

  useEffect(() => {
    localStorage.setItem('devstack-page', page);
  }, [page]);

  return { page, setPage };
}
```

---

## Toast System (`src/lib/toast.ts`)

```typescript
type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

const listeners: ((toasts: Toast[]) => void)[] = [];
let toasts: Toast[] = [];

export function toast(type: ToastType, title: string, message?: string) {
  const id = Math.random().toString(36).slice(2);
  toasts = [...toasts, { id, type, title, message }];
  listeners.forEach(fn => fn(toasts));

  setTimeout(() => {
    toasts = toasts.filter(t => t.id !== id);
    listeners.forEach(fn => fn(toasts));
  }, 3000);
}

export function toastSuccess(title: string, message?: string) {
  toast('success', title, message);
}

export function toastError(title: string, message?: string) {
  toast('error', title, message);
}

export function useToast() {
  const [current, setCurrent] = useState<Toast[]>(toasts);

  useEffect(() => {
    listeners.push(setCurrent);
    return () => {
      const idx = listeners.indexOf(setCurrent);
      if (idx > -1) listeners.splice(idx, 1);
    };
  }, []);

  return current;
}
```

---

## Theme System (`src/lib/theme.ts`)

```typescript
type Theme = 'light' | 'dark' | 'system';

export function getTheme(): Theme {
  return (localStorage.getItem('devstack-theme') as Theme) || 'system';
}

export function setTheme(theme: Theme) {
  localStorage.setItem('devstack-theme', theme);
  applyTheme(theme);
}

export function applyTheme(theme: Theme) {
  const html = document.documentElement;

  if (theme === 'system') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    html.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
  } else {
    html.setAttribute('data-theme', theme);
  }
}

export function initTheme() {
  applyTheme(getTheme());

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (getTheme() === 'system') {
      applyTheme('system');
    }
  });
}
```
