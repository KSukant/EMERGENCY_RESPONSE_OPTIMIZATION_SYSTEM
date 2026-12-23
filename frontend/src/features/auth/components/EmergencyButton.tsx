import { useNavigate } from 'react-router';
import { BigActionButton } from '@/shared/ui/BigActionButton';
import { AmbulanceIcon } from '@/shared/ui/icons';
import { auth } from '../strings';

export function EmergencyButton() {
  const navigate = useNavigate();
  return (
    <BigActionButton
      look="need"
      icon={<AmbulanceIcon />}
      hint={auth.sosNote}
      onClick={() => navigate('/sos')}
    >
      {auth.sos}
    </BigActionButton>
  );
}
