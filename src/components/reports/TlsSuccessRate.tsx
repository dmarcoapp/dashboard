import { cn } from '@/lib/utils';

/**
 * The share of sessions that succeeded, colored like the DMARC pass rate.
 */
export function TlsSuccessRate({ successful, failed }: { successful: number; failed: number }) {
  const total = successful + failed;
  if (total === 0) {
    return <span className="text-muted-foreground">-</span>;
  }
  const rate = successful / total;

  return (
    <span className={cn('font-medium', rate >= 0.99 ? 'text-green-500' : rate >= 0.9 ? 'text-yellow-500' : 'text-red-500')}>
      {rate === 1 ? '100' : (Math.floor(rate * 1000) / 10).toFixed(1)}%
    </span>
  );
}
