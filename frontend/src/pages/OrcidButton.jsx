import { BadgeCheck } from 'lucide-react';
import Icon from '../components/Icon';
import { useAuth } from '../lib/auth';

/** Simulated ORCID sign-in. Real OAuth needs an ORCID client ID and a server callback. */
export default function OrcidButton({ label = 'Continue with ORCID', onDone }) {
  const { logInWithOrcid } = useAuth();
  return (
    <div className="orcid">
      <button
        type="button"
        className="fd-btn fd-btn-secondary full"
        onClick={() => {
          logInWithOrcid();
          onDone?.();
        }}
      >
        <Icon as={BadgeCheck} /> {label}
      </button>
      <p className="hint">Not connected yet: signs you in to a demo account.</p>
    </div>
  );
}
