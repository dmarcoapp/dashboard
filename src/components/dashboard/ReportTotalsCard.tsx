import { FileText, Info, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TouchTooltip } from '@/components/ui/touch-tooltip';
import { cn } from '@/lib/utils';
import type { ReportType } from '@/types/api';

const ROWS: { type: ReportType; label: string; to: string; about: string }[] = [
  { type: 'aggregate', label: 'Aggregate', to: '/reports', about: 'Daily summaries of the mail sent in your domains’ name, by the day they began' },
  { type: 'failure', label: 'Failure', to: '/failure-reports', about: 'One message each that failed DMARC, by the day it arrived' },
  { type: 'tls', label: 'SMTP TLS', to: '/tls-reports', about: 'How mail to your domains was encrypted, by the day they began' },
];

function Trend({ trend, show }: { trend: number; show: boolean }) {
  if (!show) {
    return null;
  }

  const Icon = trend === 0 ? Minus : trend > 0 ? TrendingUp : TrendingDown;

  return (
    <span className="flex items-center text-xs text-muted-foreground">
      <Icon className="h-3.5 w-3.5" />
      <span className="ml-1 w-12 text-right">{Math.round(Math.abs(trend))}%</span>
    </span>
  );
}

/**
 * How many reports of each type the period brought, each type linking to
 * its own list.
 */
export function ReportTotalsCard({
  reports,
  comparable,
  comparison,
}: {
  reports: Record<ReportType, { count: number; trend: number }>;
  comparable: boolean;
  comparison: string;
}) {
  const total = ROWS.reduce((sum, row) => sum + reports[row.type].count, 0);

  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
        <div className="min-w-0 flex items-center gap-1.5">
          <CardTitle className="truncate text-sm font-medium leading-tight">Reports received</CardTitle>
          <TouchTooltip content={<p>Every report of the period, by type. The trend compares with the same number of days before ({comparison.replace(/^vs /, '')})</p>} side="top" className="max-w-xs">
            <Info className="h-3.5 w-3.5 shrink-0 text-muted-foreground cursor-help" />
          </TouchTooltip>
        </div>
        <div className="h-8 w-8 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
          <FileText className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="text-3xl font-bold tracking-tight">{total.toLocaleString()}</div>
        <div className="space-y-1.5">
          {ROWS.map((row) => (
            <div key={row.type} className="flex items-center justify-between gap-3 text-sm">
              <TouchTooltip content={<p>{row.about}</p>} side="left" className="max-w-xs">
                <Link to={row.to} className="min-w-0 truncate underline-offset-2 hover:underline">
                  {row.label}
                </Link>
              </TouchTooltip>
              <span className="flex items-center gap-3">
                <span className={cn('font-medium tabular-nums', reports[row.type].count === 0 && 'text-muted-foreground')}>
                  {reports[row.type].count.toLocaleString()}
                </span>
                <Trend trend={reports[row.type].trend} show={comparable} />
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
