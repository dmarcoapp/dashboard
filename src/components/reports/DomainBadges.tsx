import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface DomainBadgesProps {
  domains: string[];
  // Shown first, such as the domain the list is filtered on.
  highlight?: string;
  max?: number;
}

/**
 * The first few domains of a report, and the rest behind "+N more". A TLS
 * report from a large provider can cover hundreds of domains.
 */
export function DomainBadges({ domains, highlight = '', max = 3 }: DomainBadgesProps) {
  const needle = highlight.trim().toLowerCase();
  const ordered = needle
    ? [...domains.filter((domain) => domain.toLowerCase().includes(needle)), ...domains.filter((domain) => !domain.toLowerCase().includes(needle))]
    : domains;
  const shown = ordered.slice(0, max);
  const rest = ordered.length - shown.length;

  return (
    <div className="flex flex-wrap items-center gap-1">
      {shown.map((domain) => (
        <Badge key={domain} variant="secondary" className="font-normal max-w-[220px] truncate" title={domain}>
          {domain}
        </Badge>
      ))}
      {rest > 0 && (
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              onClick={(event) => event.stopPropagation()}
              className="text-xs text-muted-foreground underline-offset-2 hover:underline whitespace-nowrap"
            >
              +{rest} more
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-72 p-0" onClick={(event) => event.stopPropagation()}>
            <div className="border-b px-3 py-2 text-xs font-medium text-muted-foreground">{ordered.length} domains in this report</div>
            <ul className="max-h-64 overflow-y-auto py-1 text-sm">
              {ordered.map((domain) => (
                <li key={domain} className="truncate px-3 py-1" title={domain}>{domain}</li>
              ))}
            </ul>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
