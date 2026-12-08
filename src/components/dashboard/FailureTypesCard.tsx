import { KeyRound } from 'lucide-react';
import { BreakdownCard, BreakdownRow } from '@/components/dashboard/BreakdownCard';
import type { DashboardFailureReportsApi } from '@/types/api';

// The Auth-Failure values of RFC 6591, RFC 6652 and RFC 7489.
const FAILURES: Record<string, string> = {
  dkim: 'DKIM',
  spf: 'SPF',
  dmarc: 'DMARC alignment',
  signature: 'DKIM signature',
  bodyhash: 'DKIM body hash',
  revoked: 'DKIM key revoked',
  adsp: 'ADSP',
};

const LIMIT = 6;

export function FailureTypesCard({ reports }: { reports?: DashboardFailureReportsApi }) {
  const failures = reports?.authFailures ?? [];
  const total = failures.reduce((sum, failure) => sum + failure.count, 0);

  return (
    <BreakdownCard
      title="What failed"
      tooltip="Which check failed in the messages the failure reports describe"
      icon={<KeyRound className="h-4 w-4" />}
    >
      {total === 0 ? (
        <p className="text-sm text-muted-foreground">No failure reports this period</p>
      ) : (
        <div className="space-y-1.5">
          <div className="mb-3 flex items-center justify-between px-2 text-xs font-medium text-muted-foreground">
            <span>Check</span>
            <span>Reports</span>
          </div>
          {failures.slice(0, LIMIT).map((failure) => (
            <BreakdownRow
              key={failure.authFailure ?? ''}
              label={failure.authFailure ? (FAILURES[failure.authFailure] ?? failure.authFailure) : 'Not given'}
              hint={failure.authFailure ?? undefined}
              value={failure.count.toLocaleString()}
              share={failure.count / total}
              to={failure.authFailure ? `/failure-reports?filter.eq.authFailure=${encodeURIComponent(failure.authFailure)}` : undefined}
              tone={failure.authFailure ? 'default' : 'muted'}
            />
          ))}
        </div>
      )}
    </BreakdownCard>
  );
}
