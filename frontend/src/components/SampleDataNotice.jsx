import { Info } from 'lucide-react';
import Icon from './Icon';

/** Makes it plain that the seeded studies are fictional demonstration records. */
export default function SampleDataNotice({ children }) {
  return (
    <p className="sample-notice">
      <Icon as={Info} />
      <span>
        {children ?? 'Sample records for demonstration. The studies, authors and DOIs shown here are fictional.'}
      </span>
    </p>
  );
}
