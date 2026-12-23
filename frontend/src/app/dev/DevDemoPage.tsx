import { useEffect, useState } from 'react';
import { z } from 'zod';
import { api, ApiError } from '@/shared/api/client';
import { Button } from '@/shared/ui/Button';
import { toast } from '@/shared/ui/toast-store';
import { Toggle } from '@/shared/ui/Toggle';

const Flags = z.object({
  noAmbulance: z.boolean(),
  offlineAmbulanceId: z.string().nullable(),
  slow: z.boolean(),
  serverError: z.boolean(),
});
const LOCATION_KEY = 'eros.dev.noLocation';

const ONCE = [
  ['driver_rejects', 'Driver rejects the current or next offer'],
  ['hospital_declines', 'Hospital declines'],
  ['bed_lost', 'Bed is lost on the way'],
  ['all_decline', 'Every hospital declines'],
  ['old_bed_check', 'Coastline’s ICU check is 31 minutes old'],
  ['second_warning', 'Give the demo patient a second warning'],
  ['mark_fake', 'Mark the demo patient’s last case as fake'],
  ['reset', 'Reset all data'],
] as const;

export default function DevDemoPage() {
  const [flags, setFlags] = useState<z.infer<typeof Flags> | null>(null);
  const [blocked, setBlocked] = useState(() => localStorage.getItem(LOCATION_KEY) === '1');

  useEffect(() => {
    void api('GET', '/dev/flags', Flags).then(setFlags);
  }, []);

  const run = (tool: string, done?: string) =>
    api('POST', '/dev/tools', Flags, { tool })
      .then((f) => {
        setFlags(f);
        if (done) toast(`Done: ${done}`);
      })
      .catch((e: ApiError) => toast(e.message));

  return (
    <main className="mx-auto grid max-w-xl gap-4 p-4">
      <h1 className="title text-3xl">Demo failure tools</h1>
      <p className="text-soft">
        Development only. Open this in its own tab while a patient or driver tab runs a case.
      </p>
      <div className="grid gap-2">
        {ONCE.map(([tool, label]) => (
          <Button key={tool} onClick={() => run(tool, label)}>
            {label}
          </Button>
        ))}
      </div>
      {flags && (
        <div>
          <Toggle
            label="No ambulance free"
            checked={flags.noAmbulance}
            onChange={() => run('no_ambulance')}
          />
          <Toggle
            label="Driver on the case goes offline"
            checked={!!flags.offlineAmbulanceId}
            onChange={() => run('driver_offline')}
          />
          <Toggle label="Slow network" checked={flags.slow} onChange={() => run('slow_network')} />
          <Toggle label="Server error" checked={flags.serverError} onChange={() => run('server_error')} />
          <Toggle
            label="Location blocked"
            checked={blocked}
            onChange={(on) => {
              localStorage.setItem(LOCATION_KEY, on ? '1' : '0');
              setBlocked(on);
            }}
          />
        </div>
      )}
    </main>
  );
}
