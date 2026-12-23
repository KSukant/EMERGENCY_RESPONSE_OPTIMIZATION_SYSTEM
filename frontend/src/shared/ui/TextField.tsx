import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import { Field } from './Field';
import { describedBy, inputClass } from './field-classes';

export type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: ReactNode;
  error?: string;
  ref?: Ref<HTMLInputElement>;
  end?: ReactNode;
};

export function TextField({ label, hint, error, end, id, ...rest }: TextFieldProps) {
  const auto = useId();
  const key = id ?? auto;
  return (
    <Field id={key} label={label} hint={hint} error={error}>
      <div className="relative">
        <input
          {...rest}
          id={key}
          aria-invalid={!!error}
          aria-describedby={describedBy(key, hint, error)}
          className={inputClass}
        />
        {end}
      </div>
    </Field>
  );
}
