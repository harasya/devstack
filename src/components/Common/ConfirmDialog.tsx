import Icon from "@/components/Common/Icon";

interface ConfirmDialogProps {
  title: string;
  message: string;
  items?: { label: string; checked: boolean }[];
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning" | "default";
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  title,
  message,
  items,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "default",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const confirmClass =
    variant === "danger"
      ? "bg-error hover:brightness-110"
      : variant === "warning"
        ? "bg-warning hover:brightness-110"
        : "bg-primary hover:brightness-110";

  return (
    <div className="modal-overlay">
      <div className="modal w-[420px] max-w-[90vw] p-6">
        <div className="mb-3 text-base font-semibold flex items-center gap-2">
          <Icon name="alertTriangle" size={18} /> {title}
        </div>
        <div className="mb-4 text-sm text-text-secondary">
          {message}
        </div>
        {items && (
          <div className="mb-4 rounded-lg border border-border p-3 text-[13px]">
            {items.map((item, i) => (
              <label
                key={i}
                className="flex cursor-pointer items-center gap-2 py-1"
              >
                <input type="checkbox" defaultChecked={item.checked} className="accent-primary" />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="btn px-4 py-2 text-[13px]">
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={`btn border-transparent px-4 py-2 text-[13px] font-semibold text-white ${confirmClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
