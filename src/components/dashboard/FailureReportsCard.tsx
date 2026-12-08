import { Info, MailWarning, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TouchTooltip } from '@/components/ui/touch-tooltip';
import { cn } from '@/lib/utils';
import type { DashboardFailureReportsApi } from '@/types/api';

export function FailureReportsCard({ reports }: { reports?: DashboardFailureReportsApi }) {
  const count = reports?.count ?? 0;
  const trend = reports?.trend ?? 0;
  const domains = reports?.domains ?? [];
  const TrendIcon = trend === 0 ? Minus : trend > 0 ? TrendingUp : TrendingDown;

  return (
    <Card className="h-[260px] md:h-[280px] flex flex-col min-w-0">
      <CardHeader className="flex flex-row items-start sm:items-center justify-between gap-2 space-y-0 pb-3">
        <div className="min-w-0 flex items-center gap-1.5">
          <CardTitle className="truncate text-sm font-medium leading-tight">
            <Link to="/failure-reports" className="underline-offset-2 hover:underline">Failure reports</Link>
          </CardTitle>
          <TouchTooltip content={<p>Reports about single messages sent in your domains' name that failed DMARC, received during this period</p>} side="top" className="max-w-xs">
            <Info className="h-3.5 w-3.5 shrink-0 text-muted-foreground cursor-help" />
          </TouchTooltip>
        </div>
        <div className="h-8 w-8 xl:h-9 xl:w-9 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
          <MailWarning className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden">
        {count === 0 ? (
          <p className="text-sm text-muted-foreground">No failure reports this period</p>
        ) : (
          <div className="space-y-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold">{count.toLocaleString()}</span>
              <span className={cn('flex items-center text-xs font-medium', trend === 0 ? 'text-muted-foreground' : trend > 0 ? 'text-destructive' : 'text-success')}>
                <TrendIcon className="h-4 w-4" />
                <span className="ml-1">{Math.round(Math.abs(trend) * 100) / 100}%</span>
              </span>
              <span className="text-xs text-muted-foreground">vs last period</span>
            </div>
            <div className="space-y-1.5">
              {domains.map((item) => (
                <div key={item.domain ?? ''} className="flex h-5 items-center justify-between gap-3">
                  {item.domain ? (
                    <Link
                      to={`/failure-reports?filter.eq.reportedDomain=${encodeURIComponent(item.domain)}`}
                      className="min-w-0 truncate text-sm leading-5 underline-offset-2 hover:underline"
                    >
                      {item.domain}
                    </Link>
                  ) : (
                    <span className="min-w-0 truncate text-sm leading-5 text-muted-foreground">Unknown domain</span>
                  )}
                  <span className="shrink-0 text-sm font-medium leading-5">{item.count.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
