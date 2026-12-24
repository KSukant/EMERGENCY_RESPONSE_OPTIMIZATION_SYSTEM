import { useState } from 'react';
import { ui } from './strings';
import { TextField, type TextFieldProps } from './TextField';

export function PasswordField(props: TextFieldProps) {
  const [shown, setShown] = useState(false);
  return (
    <TextField
      {...props}
      type={shown ? 'text' : 'password'}
      end={
        <button
          type="button"
          onClick={() => setShown(!shown)}
          aria-label={shown ? ui.hidePassword : ui.showPassword}
          className="absolute top-0.5 right-1 h-11 min-w-11 rounded-[10px] px-3 text-sm font-semibold"
        >
          {shown ? ui.hide : ui.show}
        </button>
      }
    />
  );
}
