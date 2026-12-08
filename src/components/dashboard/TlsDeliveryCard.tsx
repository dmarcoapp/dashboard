import { Info, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TouchTooltip } from '@/components/ui/touch-tooltip';
import { TlsSuccessRate } from '@/components/reports/TlsSuccessRate';
import { cn } from '@/lib/utils';
import type { DashboardTlsApi } from '@/types/api';

export function TlsDeliveryCard({ tls }: { tls?: DashboardTlsApi }) {
  const successful = tls?.successfulSessions ?? 0;
  const failed = tls?.failedSessions ?? 0;
  const total = successful + failed;
  const domains = tls?.domains ?? [];

  return (
    <Card className="h-[260px] md:h-[280px] flex flex-col min-w-0">
      <CardHeader className="flex flex-row items-start sm:items-center justify-between gap-2 space-y-0 pb-3">
        <div className="min-w-0 flex items-center gap-1.5">
          <CardTitle className="truncate text-sm font-medium leading-tight">
            <Link to="/tls-reports" className="underline-offset-2 hover:underline">Encrypted delivery (TLS)</Link>
          </CardTitle>
          <TouchTooltip content={<p>From SMTP TLS reports: how often mail servers sending to your domains could use an encrypted connection during this period</p>} side="top" className="max-w-xs">
            <Info className="h-3.5 w-3.5 shrink-0 text-muted-foreground cursor-help" />
          </TouchTooltip>
        </div>
        <div className="h-8 w-8 xl:h-9 xl:w-9 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
          <Lock className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden">
        {total === 0 ? (
          <p className="text-sm text-muted-foreground">No TLS reports this period. A domain gets them once it publishes a _smtp._tls record.</p>
        ) : (
          <div className="space-y-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold"><TlsSuccessRate successful={successful} failed={failed} /></span>
              <span className="text-xs text-muted-foreground">
                {failed.toLocaleString()} of {total.toLocaleString()} sessions failed
              </span>
            </div>
            <div className="space-y-1.5">
              {domains.map((item) => (
                <div key={item.domain} className="flex h-5 items-center justify-between gap-3">
                  <Link
                    to={`/tls-reports?filter.eq.policies.policyDomain=${encodeURIComponent(item.domain)}`}
                    className="min-w-0 truncate text-sm leading-5 underline-offset-2 hover:underline"
                  >
                    {item.domain}
                  </Link>
                  <span className={cn('shrink-0 text-sm font-medium leading-5', item.failedSessions > 0 ? 'text-red-500' : 'text-muted-foreground')}>
                    {item.failedSessions > 0 ? `${item.failedSessions.toLocaleString()} failed` : 'no failures'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
