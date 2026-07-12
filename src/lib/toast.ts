import { create } from "zustand";

export interface Toast {
  id: string;
  type: "success" | "error" | "warning" | "info";
  title: string;
  message?: string;
  duration?: number;
  action?: { label: string; onClick: () => void };
}

interface ToastStore {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, "id">) => void;
  removeToast: (id: string) => void;
  clearToasts: () => void;
}

let toastCounter = 0;

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (toast) => {
    const id = `toast-${++toastCounter}`;
    const entry: Toast = { ...toast, id };
    set((state) => ({ toasts: [...state.toasts, entry] }));

    const duration = toast.duration ?? (toast.type === "error" ? 8000 : 4000);
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, duration);
  },
  removeToast: (id) => {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },
  clearToasts: () => {
    set({ toasts: [] });
  },
}));

// Helper functions
export function toastSuccess(title: string, message?: string) {
  useToastStore.getState().addToast({ type: "success", title, message });
}

export function toastError(title: string, message?: string) {
  useToastStore.getState().addToast({ type: "error", title, message });
}

export function toastWarning(title: string, message?: string) {
  useToastStore.getState().addToast({ type: "warning", title, message });
}

export function toastInfo(title: string, message?: string) {
  useToastStore.getState().addToast({ type: "info", title, message });
}
