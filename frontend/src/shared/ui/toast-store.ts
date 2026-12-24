import { create } from 'zustand';

export type ToastAction = { label: string; run: () => void };
export const useToastStore = create<{ text: string; open: boolean; action: ToastAction | null }>(() => ({
  text: '',
  open: false,
  action: null,
}));

let timer: ReturnType<typeof setTimeout> | undefined;

/** The words stay in place while the toast fades out. */
export const dismissToast = () => useToastStore.setState({ open: false });

export function toast(text: string, ms = 3500, action: ToastAction | null = null) {
  clearTimeout(timer);
  useToastStore.setState({ text, open: true, action });
  timer = setTimeout(dismissToast, ms);
}
