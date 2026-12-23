import { useId, type Ref, type SelectHTMLAttributes } from 'react';
import { Field } from './Field';
import { describedBy, inputClass } from './field-classes';

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  hint?: string;
  error?: string;
  options: { value: string; label: string }[];
  ref?: Ref<HTMLSelectElement>;
};

export function Select({ label, hint, error, options, ...rest }: Props) {
  const id = useId();
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      <select
        {...rest}
        id={id}
        aria-invalid={!!error}
        aria-describedby={describedBy(id, hint, error)}
        className={inputClass}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-page text-ink">
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}
