import { Info } from 'lucide-react';
import Icon from './Icon';

/** A short message with an info icon, e.g. a study's review status. */
export default function Notice({ children, role }) {
  return (
    <p className="notice" role={role}>
      <Icon as={Info} />
      <span>{children}</span>
    </p>
  );
}
