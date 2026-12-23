import { Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Badge } from '@/shared/ui/Badge';
import { BigActionButton } from '@/shared/ui/BigActionButton';
import { Button } from '@/shared/ui/Button';
import { Call108 } from '@/shared/ui/Call108';
import { Chip } from '@/shared/ui/Chip';
import { CodeField } from '@/shared/ui/CodeField';
import { CountdownRing } from '@/shared/ui/CountdownRing';
import { Dialog } from '@/shared/ui/Dialog';
import { EmergencyFooter } from '@/shared/ui/EmergencyFooter';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { IconButton } from '@/shared/ui/IconButton';
import { AmbulanceIcon } from '@/shared/ui/icons';
import { OfflineBanner } from '@/shared/ui/OfflineBanner';
import { PasswordField } from '@/shared/ui/PasswordField';
import { PhoneField } from '@/shared/ui/PhoneField';
import { ProgressLane } from '@/shared/ui/ProgressLane';
import { Select } from '@/shared/ui/Select';
import { Sheet } from '@/shared/ui/Sheet';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusStrip } from '@/shared/ui/StatusStrip';
import { TextField } from '@/shared/ui/TextField';
import { TimeNumber } from '@/shared/ui/TimeNumber';
import { Timeline } from '@/shared/ui/Timeline';
import { toast } from '@/shared/ui/toast-store';
import { Toggle } from '@/shared/ui/Toggle';

const Part = ({ name, children }: { name: string; children: ReactNode }) => (
  <section className="grid gap-3 border-t-[1.5px] border-line py-6">
    <h2 className="title text-xl">{name}</h2>
    {children}
  </section>
);

const items = [
  { id: '1', at: 0, text: 'SOS sent' },
  { id: '2', at: 480_000, text: 'Ambulance 07 accepts' },
];

export default function DevUiPage() {
  const [on, setOn] = useState(true);
  const [sheet, setSheet] = useState<'sheet' | 'dialog' | null>(null);
  return (
    <main className="mx-auto grid max-w-2xl px-4 pb-24">
      <h1 className="title py-6 text-3xl">Design system</h1>
      <button
        type="button"
        className="min-h-11 justify-self-start underline"
        onClick={() => document.documentElement.classList.toggle('night')}
      >
        Switch day and night
      </button>
      <Part name="Button (hover, focus and press by using them)">
        <div className="flex flex-wrap items-start gap-3">
          <Button look="blue">Blue</Button>
          <Button>Outline</Button>
          <Button look="ink">Ink</Button>
          <Button look="plain">Plain</Button>
          <Button loading>Loading</Button>
          <Button disabledReason="Go on duty first">Disabled</Button>
          <Button error="That did not send. Try again.">Error</Button>
        </div>
      </Part>
      <Part name="BigActionButton">
        <BigActionButton>I reached the patient</BigActionButton>
        <BigActionButton loading>Sending</BigActionButton>
        <BigActionButton disabledReason="Waiting for your location">Accept case</BigActionButton>
        <BigActionButton look="need" icon={<AmbulanceIcon />} hint="No login needed">
          Get an ambulance now
        </BigActionButton>
        <Call108 />
      </Part>
      <Part name="IconButton">
        <div className="flex gap-3">
          <IconButton label="Add">
            <Plus size={20} />
          </IconButton>
          <IconButton label="Loading" loading>
            <Plus size={20} />
          </IconButton>
          <IconButton label="Disabled" disabled>
            <Plus size={20} />
          </IconButton>
        </div>
      </Part>
      <Part name="Fields">
        <TextField label="Name" hint="As on your ID" />
        <TextField label="Name with error" error="Enter your name." />
        <TextField label="Disabled" disabled value="Cannot change" readOnly />
        <PhoneField label="Phone number" />
        <PasswordField label="Password" />
        <CodeField label="6 digit code" />
        <Select label="Reason" options={[{ value: 'a', label: 'Too far away' }]} />
        <Select label="Reason with error" error="Pick a reason." options={[{ value: '', label: 'Choose' }]} />
      </Part>
      <Part name="Toggle and Chip">
        <Toggle label="Sound" checked={on} onChange={setOn} />
        <Toggle label="Real GPS" checked={false} onChange={setOn} disabledReason="Location is blocked" />
        <Toggle label="Saving" checked loading onChange={setOn} />
        <div className="flex flex-wrap gap-2">
          <Chip pressed>Awake</Chip>
          <Chip pressed={false}>Breathing</Chip>
          <Chip pressed={false} disabled>
            On oxygen
          </Chip>
        </div>
      </Part>
      <Part name="Sheet, Dialog, Toast">
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setSheet('sheet')}>Open sheet</Button>
          <Button onClick={() => setSheet('dialog')}>Open dialog</Button>
          <Button onClick={() => toast('Live link copied.')}>Show toast</Button>
        </div>
        <Sheet open={sheet === 'sheet'} title="Why this hospital?" onClose={() => setSheet(null)}>
          Nearest with a heart doctor and a free ICU bed.
        </Sheet>
        <Dialog open={sheet === 'dialog'} title="Cancel the ambulance?" onClose={() => setSheet(null)}>
          Cancelling never counts as fake.
        </Dialog>
      </Part>
      <Part name="StatusStrip and ProgressLane">
        <StatusStrip tone="ready">Bed and doctor are ready</StatusStrip>
        <StatusStrip tone="wait">Asking Coastline Hospital for a bed</StatusStrip>
        <StatusStrip tone="notice">The hospital changed</StatusStrip>
        <ProgressLane name="Ambulance 07" state="On the way to you" value={0.4} tone="move" />
        <ProgressLane
          name="Coastline Hospital with a very long name that must wrap on a narrow phone"
          state="Bed held"
          value={0.7}
          tone="ready"
        />
      </Part>
      <Part name="TimeNumber and CountdownRing">
        <TimeNumber value={6} caption="min until ambulance 07 reaches you" />
        <TimeNumber value="Here" caption="The crew is with you now" />
        <CountdownRing left={21} total={30} label="Seconds to answer" />
      </Part>
      <Part name="Empty, Error, Skeleton, Offline">
        <EmptyState title="No past cases">Cases you send appear here.</EmptyState>
        <ErrorState onRetry={() => toast('Trying again')} />
        <Skeleton />
        <OfflineBanner forceShow queued={2} />
      </Part>
      <Part name="Badge and Timeline">
        <div className="flex flex-wrap gap-2">
          <Badge kind="new" />
          <Badge kind="trusted" />
          <Badge kind="warning" />
          <Badge kind="red" />
        </div>
        <Timeline items={items} />
      </Part>
      <EmergencyFooter />
    </main>
  );
}
