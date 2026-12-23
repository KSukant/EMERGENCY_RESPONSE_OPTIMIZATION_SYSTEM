import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from '@/app/App';
import { onSessionExpired, setTransport } from '@/shared/api/client';
import { restoreSession, signedOut } from '@/shared/api/hooks/use-session';
import '@/styles/base.css';

// The demo server is left out of a build made for a real backend.
setTransport(
  import.meta.env.VITE_API_MODE === 'real'
    ? import('@/shared/api/real-transport').then((m) => m.createRealTransport(import.meta.env.VITE_API_URL))
    : import('@/mock/server').then((m) => m.createDemoTransport()),
);
onSessionExpired(() => signedOut());
void restoreSession();
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
