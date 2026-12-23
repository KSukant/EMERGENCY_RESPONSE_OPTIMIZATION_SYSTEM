import { WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useServerTrouble } from '@/shared/api/hooks/use-server-trouble';
import { useOnline } from '@/shared/lib/use-online';
import { ui } from './strings';

export function OfflineBanner({ queued = 0, forceShow }: { queued?: number; forceShow?: boolean }) {
  const online = useOnline();
  const trouble = useServerTrouble();
  // Online, an update is normally gone in under a second: only speak up if it gets stuck.
  const pending = queued > 0;
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const id = setTimeout(() => setStuck(true), 2000);
    return () => {
      clearTimeout(id);
      setStuck(false);
    };
  }, [pending]);
  const offline = !online || forceShow;
  if (!offline && !stuck && !trouble) return null;
  return (
    <div role="status" className="flex items-center gap-2.5 bg-ink px-4 py-2 text-sm font-semibold text-page">
      <WifiOff size={18} className="shrink-0" aria-hidden />
      <span>
        {offline ? `${ui.offline} ` : trouble && `${ui.unreachable} `}
        {queued > 0 && ui.offlineQueued(queued)}
      </span>
    </div>
  );
}
