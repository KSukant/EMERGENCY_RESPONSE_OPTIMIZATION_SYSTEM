import { create } from 'zustand';

export const useToastStore = create<{ text: string; id: number }>(() => ({ text: '', id: 0 }));

let timer: ReturnType<typeof setTimeout> | undefined;

export function toast(text: string, ms = 3500) {
  clearTimeout(timer);
  useToastStore.setState((s) => ({ text, id: s.id + 1 }));
  timer = setTimeout(() => useToastStore.setState({ text: '' }), ms);
}
