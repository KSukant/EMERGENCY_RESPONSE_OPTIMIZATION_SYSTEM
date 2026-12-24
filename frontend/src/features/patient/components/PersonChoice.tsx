import type { SavedPerson } from '@/shared/api/contract';
import { cx } from '@/shared/lib/cx';
import { patient as t } from '../strings';

type Props = { people: SavedPerson[]; chosen: string | undefined; onChoose: (id: string) => void };

/** Three across on a phone, three large rows beside the SOS field on a laptop. */
export function PersonChoice({ people, chosen, onChoose }: Props) {
  return (
    <fieldset className="who m-0 border-0 p-0">
      <legend className="mb-2 p-0 font-semibold">{t.home.forWho}</legend>
      <div>
        {people.map((p) => (
          <label key={p.id} className={cx('who-row', p.id === chosen ? 'bg-ink text-page' : 'bg-wash')}>
            <input
              type="radio"
              name="person"
              className="sr-only"
              checked={p.id === chosen}
              onChange={() => onChoose(p.id)}
            />
            <b>{t.home.relation[p.relation]}</b>
            <span className="truncate">{p.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
