import type { ReactNode } from 'react';
import { Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TouchTooltip } from '@/components/ui/touch-tooltip';
import { cn } from '@/lib/utils';

interface BreakdownCardProps {
  title: string;
  tooltip: string;
  icon: ReactNode;
  children: ReactNode;
}

// A dashboard card of the same size as the others, for a breakdown.
export function BreakdownCard({ title, tooltip, icon, children }: BreakdownCardProps) {
  return (
    <Card className="h-[260px] md:h-[280px] flex flex-col min-w-0">
      <CardHeader className="flex flex-row items-start sm:items-center justify-between gap-2 space-y-0 pb-3">
        <div className="min-w-0 flex items-center gap-1.5">
          <CardTitle className="truncate text-sm font-medium leading-tight">{title}</CardTitle>
          <TouchTooltip content={<p>{tooltip}</p>} side="top" className="max-w-xs">
            <Info className="h-3.5 w-3.5 shrink-0 text-muted-foreground cursor-help" />
          </TouchTooltip>
        </div>
        <div className="h-8 w-8 xl:h-9 xl:w-9 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
          {icon}
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden">{children}</CardContent>
    </Card>
  );
}

interface BreakdownRowProps {
  label: string;
  // Shown on hover, such as the value as the report gave it.
  hint?: string;
  value: string;
  // The row's share of the whole, from 0 to 1, drawn behind it.
  share: number;
  to?: string;
  tone?: 'default' | 'warning' | 'muted';
}

// One line of a breakdown, its share drawn as a bar behind it.
export function BreakdownRow({ label, hint, value, share, to, tone = 'default' }: BreakdownRowProps) {
  const text = to ? (
    <Link to={to} className="min-w-0 truncate underline-offset-2 hover:underline">
      {label}
    </Link>
  ) : (
    <span className="min-w-0 truncate">{label}</span>
  );

  return (
    <div className="relative flex h-6 items-center justify-between gap-3 overflow-hidden rounded px-2 text-sm leading-5" title={hint}>
      <div
        aria-hidden
        className={cn(
          'absolute inset-y-0 left-0 rounded',
          tone === 'warning' ? 'bg-amber-500/20' : tone === 'muted' ? 'bg-muted' : 'bg-primary/15',
        )}
        style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%` }}
      />
      <span className={cn('relative flex min-w-0', tone === 'muted' && 'text-muted-foreground')}>{text}</span>
      <span className="relative shrink-0 font-medium">{value}</span>
    </div>
  );
}
