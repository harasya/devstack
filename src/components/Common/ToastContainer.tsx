import { useToastStore, type Toast } from "@/lib/toast";

const typeStyles: Record<Toast["type"], { bg: string; icon: string }> = {
  success: { bg: "rgba(34,197,94,0.15)", icon: "✅" },
  error: { bg: "rgba(239,68,68,0.15)", icon: "❌" },
  warning: { bg: "rgba(245,158,11,0.15)", icon: "⚠" },
  info: { bg: "rgba(59,130,246,0.15)", icon: "ℹ" },
};

const typeBorder: Record<Toast["type"], string> = {
  success: "var(--color-success)",
  error: "var(--color-error)",
  warning: "var(--color-warning)",
  info: "var(--color-primary)",
};

export default function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const removeToast = useToastStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div
      style={{
        position: "fixed",
        bottom: "16px",
        right: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        zIndex: 2000,
        maxWidth: "380px",
      }}
    >
      {toasts.map((toast) => {
        const { bg, icon } = typeStyles[toast.type];
        return (
          <div
            key={toast.id}
            style={{
              backgroundColor: "var(--color-card)",
              border: `1px solid ${typeBorder[toast.type]}`,
              borderLeft: `4px solid ${typeBorder[toast.type]}`,
              borderRadius: "10px",
              padding: "12px 16px",
              boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
              animation: "slideIn 0.2s ease-out",
            }}
          >
            <span style={{ fontSize: "16px", flexShrink: 0 }}>{icon}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: "13px", fontWeight: 600, marginBottom: "2px" }}>{toast.title}</div>
              {toast.message && (
                <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", wordBreak: "break-word" }}>
                  {toast.message}
                </div>
              )}
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "var(--color-text-secondary)",
                fontSize: "14px",
                padding: "2px",
                flexShrink: 0,
              }}
            >
              ✕
            </button>
          </div>
        );
      })}

      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
