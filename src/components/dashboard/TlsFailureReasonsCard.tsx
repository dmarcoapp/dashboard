import { ShieldX } from 'lucide-react';
import { BreakdownCard, BreakdownRow } from '@/components/dashboard/BreakdownCard';
import type { DashboardTlsApi } from '@/types/api';

// The result types of RFC 8460, section 4.3.
const REASONS: Record<string, string> = {
  'starttls-not-supported': 'STARTTLS not offered',
  'certificate-host-mismatch': 'Certificate name mismatch',
  'certificate-expired': 'Certificate expired',
  'certificate-not-trusted': 'Certificate not trusted',
  'validation-failure': 'Validation failed',
  'tlsa-invalid': 'TLSA record invalid',
  'dnssec-invalid': 'DNSSEC invalid',
  'dane-required': 'DANE required but missing',
  'sts-policy-fetch-error': 'MTA-STS policy not fetched',
  'sts-policy-invalid': 'MTA-STS policy invalid',
  'sts-webpki-invalid': 'MTA-STS certificate invalid',
};

const LIMIT = 6;

export function TlsFailureReasonsCard({ tls }: { tls?: DashboardTlsApi }) {
  const reasons = tls?.failureReasons ?? [];
  const failed = reasons.reduce((sum, reason) => sum + reason.sessions, 0);
  const shown = reasons.slice(0, LIMIT);
  const rest = reasons.slice(LIMIT).reduce((sum, reason) => sum + reason.sessions, 0);

  return (
    <BreakdownCard
      title="Why TLS failed"
      tooltip="Why encrypted delivery failed this period, as the sending servers reported it"
      icon={<ShieldX className="h-4 w-4" />}
    >
      {failed === 0 ? (
        <p className="text-sm text-muted-foreground">No failed sessions this period</p>
      ) : (
        <div className="space-y-1.5">
          <div className="mb-3 flex items-center justify-between px-2 text-xs font-medium text-muted-foreground">
            <span>Reason</span>
            <span>Failed sessions</span>
          </div>
          {shown.map((reason) => (
            <BreakdownRow
              key={reason.resultType ?? ''}
              label={reason.resultType ? (REASONS[reason.resultType] ?? reason.resultType) : 'Reason not given'}
              hint={reason.resultType ?? undefined}
              value={reason.sessions.toLocaleString()}
              share={reason.sessions / failed}
              tone={reason.resultType ? 'warning' : 'muted'}
            />
          ))}
          {rest > 0 && (
            <p className="px-2 text-xs text-muted-foreground">
              {rest.toLocaleString()} more for other reasons
            </p>
          )}
        </div>
      )}
    </BreakdownCard>
  );
}
