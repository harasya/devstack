interface TerminalPanelProps {
  onClose: () => void;
}

export default function TerminalPanel({ onClose }: TerminalPanelProps) {
  return (
    <div
      style={{
        height: "200px",
        backgroundColor: "#1a1b26",
        borderTop: "1px solid var(--color-border)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "6px 12px",
          backgroundColor: "#16161e",
          borderBottom: "1px solid #2f3344",
        }}
      >
        <div style={{ display: "flex", gap: "8px" }}>
          <span style={{ color: "#a9b1d6", fontSize: "12px", cursor: "pointer", padding: "2px 8px", borderRadius: "4px", backgroundColor: "#2f3344" }}>
            my-laravel-app
          </span>
          <span style={{ color: "#565f89", fontSize: "12px", cursor: "pointer", padding: "2px 8px" }}>
            nuxt-blog
          </span>
        </div>
        <button
          onClick={onClose}
          style={{
            background: "none",
            border: "none",
            color: "#565f89",
            cursor: "pointer",
            fontSize: "14px",
          }}
        >
          ✕
        </button>
      </div>
      <div style={{ flex: 1, padding: "8px 12px", fontFamily: "monospace", fontSize: "13px", color: "#a9b1d6", overflow: "auto" }}>
        <div style={{ color: "#565f89" }}>~/Devstack/projects/laravel-app</div>
        <div style={{ display: "flex", alignItems: "center" }}>
          <span style={{ color: "#73daca" }}>$</span>
          <span style={{ marginLeft: "8px", color: "#c0caf5" }}>php artisan migrate</span>
        </div>
        <div style={{ color: "#9ece6a" }}>Migration table created successfully.</div>
        <div style={{ color: "#9ece6a" }}>Migrating: 2014_10_12_000000_create_users_table</div>
        <div style={{ color: "#9ece6a" }}>Migrated: 2014_10_12_000000_create_users_table (45ms)</div>
        <div style={{ display: "flex", alignItems: "center" }}>
          <span style={{ color: "#73daca" }}>$</span>
          <span style={{ marginLeft: "8px", color: "#c0caf5", animation: "blink 1s infinite" }}>_</span>
        </div>
      </div>
    </div>
  );
}
