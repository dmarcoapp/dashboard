import { CloudOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { TouchTooltip } from '@/components/ui/touch-tooltip';
import { DateTimeDisplay } from '@/components/ui/datetime-display';
import { cn } from '@/lib/utils';
import type { DomainApi } from '@/types/domain';

interface InactiveDomainBadgeProps {
  domain: DomainApi;
  className?: string;
}

// Shown once the daily check has found no trace of the domain in DNS on
// three days in a row, which usually means it expired or was deleted.
export function InactiveDomainBadge({ domain, className }: InactiveDomainBadgeProps) {
  if (!domain.inactiveSince) return null;

  return (
    <TouchTooltip
      side="top"
      className="max-w-xs"
      content={
        <p>
          Missing from DNS since{' '}
          {domain.missingSince ? <DateTimeDisplay date={domain.missingSince} /> : 'the last checks'}.
          The domain may have expired or been deleted.
        </p>
      }
    >
      <Badge
        variant="outline"
        className={cn('gap-1 w-fit bg-muted text-muted-foreground border-border hover:bg-muted/80', className)}
      >
        <CloudOff className="h-3 w-3" />
        Inactive
      </Badge>
    </TouchTooltip>
  );
}
