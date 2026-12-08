import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BreakdownCard, BreakdownRow } from '@/components/dashboard/BreakdownCard';
import type { DashboardTlsApi } from '@/types/api';

const POLICIES: Record<string, string> = {
  tlsa: 'DANE',
  sts: 'MTA-STS',
  'no-policy-found': 'No policy',
};

const DOMAIN_LIMIT = 3;

export function TlsPoliciesCard({ tls }: { tls?: DashboardTlsApi }) {
  const policies = tls?.policies;
  const types = policies?.types ?? [];
  const domainCount = types.reduce((sum, type) => sum + type.domains, 0);
  const withoutPolicy = policies?.withoutPolicy ?? [];
  const more = (policies?.withoutPolicyCount ?? 0) - Math.min(withoutPolicy.length, DOMAIN_LIMIT);

  return (
    <BreakdownCard
      title="TLS policies"
      tooltip="Whether senders found an MTA-STS or DANE policy, which makes encryption mandatory"
      icon={<ShieldCheck className="h-4 w-4" />}
    >
      {domainCount === 0 ? (
        <p className="text-sm text-muted-foreground">No TLS reports this period</p>
      ) : (
        <div className="space-y-1.5">
          <div className="mb-3 flex items-center justify-between px-2 text-xs font-medium text-muted-foreground">
            <span>Policy</span>
            <span>Domains</span>
          </div>
          {types.map((type) => (
            <BreakdownRow
              key={type.policyType}
              label={POLICIES[type.policyType] ?? type.policyType}
              hint={`${type.sessions.toLocaleString()} sessions`}
              value={type.domains.toLocaleString()}
              share={type.domains / domainCount}
              tone={type.policyType === 'no-policy-found' ? 'warning' : 'default'}
            />
          ))}
          {withoutPolicy.length > 0 && (
            <div className="pt-2">
              <p className="mb-1 px-2 text-xs font-medium text-muted-foreground">Without a policy</p>
              {withoutPolicy.slice(0, DOMAIN_LIMIT).map((item) => (
                <div key={item.domain} className="flex h-5 items-center justify-between gap-3 px-2">
                  <Link
                    to={`/tls-reports?filter.eq.policies.policyDomain=${encodeURIComponent(item.domain)}`}
                    className="min-w-0 truncate text-sm leading-5 underline-offset-2 hover:underline"
                  >
                    {item.domain}
                  </Link>
                  <span className="shrink-0 text-xs text-muted-foreground">{item.sessions.toLocaleString()} sessions</span>
                </div>
              ))}
              {more > 0 && <p className="px-2 text-xs text-muted-foreground">And {more.toLocaleString()} more</p>}
            </div>
          )}
        </div>
      )}
    </BreakdownCard>
  );
}
