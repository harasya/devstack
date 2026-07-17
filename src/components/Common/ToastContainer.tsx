import { useToastStore, type Toast } from "@/lib/toast";
import Icon, { type IconName } from "@/components/Common/Icon";

const typeStyles: Record<Toast["type"], { icon: IconName; border: string }> = {
  success: { icon: "checkCircle", border: "border-success" },
  error: { icon: "xCircle", border: "border-error" },
  warning: { icon: "alertTriangle", border: "border-warning" },
  info: { icon: "info", border: "border-primary" },
};

export default function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const removeToast = useToastStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed right-4 bottom-4 z-[2000] flex max-w-[380px] flex-col gap-2">
      {toasts.map((toast) => {
        const { icon, border } = typeStyles[toast.type];
        return (
          <div
            key={toast.id}
            className={`animate-toast-in flex items-start gap-2.5 rounded-[10px] border border-l-4 bg-card px-4 py-3 shadow-elevated ${border}`}
          >
            <span className="shrink-0"><Icon name={icon} size={16} /></span>
            <div className="min-w-0 flex-1">
              <div className="mb-0.5 text-[13px] font-semibold">{toast.title}</div>
              {toast.message && (
                <div className="text-xs break-words text-text-secondary">
                  {toast.message}
                </div>
              )}
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="shrink-0 cursor-pointer border-none bg-transparent p-0.5 text-sm text-text-secondary transition-colors hover:text-text"
            >
              <Icon name="x" size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
