import { TextField, type TextFieldProps } from './TextField';

export const CodeField = (props: TextFieldProps) => (
  <TextField inputMode="numeric" autoComplete="one-time-code" maxLength={6} {...props} />
);
