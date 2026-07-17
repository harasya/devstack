import { create } from "zustand";

interface ConfirmState {
  confirm: { open: boolean; title: string; message: string; onConfirm: () => void };
  showConfirm: (title: string, message: string, onConfirm: () => void) => void;
  closeConfirm: () => void;
}

export const useConfirmStore = create<ConfirmState>((set) => ({
  confirm: { open: false, title: "", message: "", onConfirm: () => {} },

  showConfirm: (title, message, onConfirm) => {
    set({ confirm: { open: true, title, message, onConfirm } });
  },

  closeConfirm: () => {
    set((state) => ({ confirm: { ...state.confirm, open: false } }));
  },
}));
