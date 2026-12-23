import { TextField, type TextFieldProps } from './TextField';

export const PhoneField = (props: TextFieldProps) => (
  <TextField type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={12} {...props} />
);
