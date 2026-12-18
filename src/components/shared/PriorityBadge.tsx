import { AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

/**
 * HCI: high priority was shown ONLY as a coloured ring. Now it is a text label
 * with a warning icon, readable by colour-blind staff and from a distance.
 */
export function PriorityBadge({ priority }: { priority?: string | null }) {
  if (priority !== 'high') return null;
  return (
    <Badge className="gap-1.5 bg-red-700 px-2.5 py-1 text-sm font-bold uppercase tracking-wide text-white">
      <AlertTriangle className="size-4!" aria-hidden="true" />
      High priority
    </Badge>
  );
}
