import { ShieldAlert } from 'lucide-react';
import { TopIpAggregateCard } from '@/components/dashboard/TopIpAggregateCard';
import type { TopIpAggregate } from '@/types/api';

interface TopOffendersCardProps {
  offenders?: TopIpAggregate[];
}

export function TopOffendersCard({ offenders }: TopOffendersCardProps) {
  return (
    <TopIpAggregateCard
      title="Top failing sources"
      tooltip="IP addresses whose mail failed DMARC most often, whether receivers delivered it or not. Often your own senders that are not set up yet, not attackers"
      icon={<ShieldAlert className="h-4 w-4" />}
      items={offenders}
      emptyMessage="No mail failed DMARC this period"
      orgNameFallback="Unknown"
    />
  );
}
