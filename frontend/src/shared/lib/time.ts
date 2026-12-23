export const clock = (ms: number) =>
  new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })
    .format(ms)
    .toLowerCase();

export const day = (ms: number) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(ms);

export const isToday = (ms: number) => new Date(ms).toDateString() === new Date().toDateString();

export const secondsLeft = (until: number, now: number) => Math.max(0, Math.ceil((until - now) / 1000));

export const minutes = (seconds: number) => Math.max(0, Math.ceil(seconds / 60));

export const ago = (ms: number, now: number) => {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  return s < 60 ? `${s} seconds ago` : `${Math.round(s / 60)} min ago`;
};
