import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Role } from '@/shared/api/contract';
import { cx } from '@/shared/lib/cx';
import { ControlIcon, DriverIcon, HospitalIcon, PatientIcon } from '@/shared/ui/icons';
import { auth } from '../strings';
import { LoginForm } from './LoginForm';

const icons = { patient: PatientIcon, driver: DriverIcon, hospital: HospitalIcon, control: ControlIcon };

export function RolePicker({ role, onPick }: { role: Role | null; onPick: (r: Role | null) => void }) {
  const [waitUntil, setWaitUntil] = useState(0);
  return (
    <div className={cx(role && 'open')}>
      {Role.options.map((id) => {
        const Icon = icons[id];
        const shown = role === id;
        return (
          <div className="role" key={id}>
            <button
              type="button"
              className="pick"
              aria-expanded={shown}
              aria-controls={`slot-${id}`}
              onClick={() => onPick(shown ? null : id)}
            >
              <Icon />
              <span>
                <b>{auth.roles[id].name}</b>
                <small>{auth.roles[id].line}</small>
              </span>
              <ChevronRight className="go" size={20} aria-hidden />
            </button>
            <div className={cx('slot', shown && 'show')} id={`slot-${id}`}>
              <div>
                <LoginForm role={id} waitUntil={waitUntil} onWait={setWaitUntil} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
