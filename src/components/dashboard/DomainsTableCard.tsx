import { useState } from 'react';
import { Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TouchTooltip } from '@/components/ui/touch-tooltip';
import { cn } from '@/lib/utils';
import type { DashboardDomainApi } from '@/types/api';

const SHOWN = 10;

const percent = (rate: number | null): string => (rate === null ? '–' : `${(rate * 100).toFixed(1)}%`);

function PassRateChange({ points }: { points: number | null }) {
  if (points === null || Math.abs(points) < 0.05) {
    return null;
  }

  return (
    <span className={cn('ml-1.5 text-xs', points > 0 ? 'text-success' : 'text-warning')}>
      {points > 0 ? '▲' : '▼'} {Math.abs(points).toFixed(1)}
    </span>
  );
}

/**
 * Every domain that reported in the period, so one domain going wrong does
 * not hide in the totals.
 */
export function DomainsTableCard({ domains, comparable }: { domains: DashboardDomainApi[]; comparable: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? domains : domains.slice(0, SHOWN);

  return (
    <Card className="min-w-0">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-1.5">
          <CardTitle className="text-sm font-medium">Domains</CardTitle>
          <TouchTooltip
            content={<p>Each domain that reported in the period: the policy its latest report stated, and what became of its mail. The arrow is the change in pass rate, in percentage points, against the period before</p>}
            side="top"
            className="max-w-xs"
          >
            <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
          </TouchTooltip>
        </div>
      </CardHeader>
      <CardContent>
        {domains.length === 0 ? (
          <p className="text-sm text-muted-foreground">No domain reported in this period</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Domain</TableHead>
                    <TableHead>Policy</TableHead>
                    <TableHead className="text-right">Messages</TableHead>
                    <TableHead className="text-right">Passed DMARC</TableHead>
                    <TableHead className="text-right">Failed, still delivered</TableHead>
                    <TableHead className="text-right">Rejected or quarantined</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.map((domain) => (
                    <TableRow key={domain.domain}>
                      <TableCell className="max-w-[16rem]">
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className={cn('h-2 w-2 shrink-0 rounded-full', domain.needsAttention ? 'bg-warning' : 'bg-success')}
                            aria-label={domain.needsAttention ? 'Needs attention' : 'No issues'}
                          />
                          {domain.domainId ? (
                            <Link to={`/domains/${domain.domainId}`} className="truncate underline-offset-2 hover:underline">
                              {domain.domain}
                            </Link>
                          ) : (
                            <span className="truncate">{domain.domain}</span>
                          )}
                          {domain.isNew && (
                            <span className="shrink-0 rounded border px-1 text-[11px] text-muted-foreground">new</span>
                          )}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {domain.policy ?? 'unknown'}
                        {domain.previousPolicy && <span className="ml-1 text-xs">(was {domain.previousPolicy})</span>}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{domain.messages.toLocaleString()}</TableCell>
                      <TableCell className={cn('text-right tabular-nums whitespace-nowrap', domain.needsAttention && 'text-warning font-medium')}>
                        {percent(domain.passRate)}
                        {comparable && <PassRateChange points={domain.passRateChangePoints} />}
                      </TableCell>
                      <TableCell className={cn('text-right tabular-nums', domain.failedDelivered > 0 && domain.needsAttention && 'text-warning font-medium')}>
                        {domain.failedDelivered.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{domain.blocked.toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {domains.length > SHOWN && (
              <Button variant="ghost" size="sm" className="mt-2 -ml-2" onClick={() => setExpanded((value) => !value)}>
                {expanded ? 'Show fewer' : `Show all ${domains.length} domains`}
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
