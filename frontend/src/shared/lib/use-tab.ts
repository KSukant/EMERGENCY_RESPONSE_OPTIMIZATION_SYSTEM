import { useEffect } from 'react';

const van = 'M2 22V9h18v13zM20 13h6l5 5v4H20zM9 12h4v2.5h2.5v4H13V21H9v-2.5H6.5v-4H9z';

/** The ambulance icon, in the colours of two tokens. */
function icon(back: string, front: string) {
  const css = getComputedStyle(document.documentElement);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="${css.getPropertyValue(back)}"/><path fill="${css.getPropertyValue(front)}" fill-rule="evenodd" d="${van}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Says the state of this screen in the browser tab. `urgent` turns the icon red. */
export function useTab(title: string, urgent = false) {
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) return;
    link.type = 'image/svg+xml';
    link.href = urgent ? icon('--need-fill', '--on-need') : icon('--move', '--on');
  }, [urgent]);
  useEffect(() => {
    document.title = title ? `${title} | EROS` : 'EROS';
    return () => void (document.title = 'EROS');
  }, [title]);
}
