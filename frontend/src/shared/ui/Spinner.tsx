import { LoaderCircle } from 'lucide-react';
import { ui } from './strings';

export const Spinner = () => (
  <LoaderCircle size={18} className="animate-spin" role="img" aria-label={ui.loading} />
);
