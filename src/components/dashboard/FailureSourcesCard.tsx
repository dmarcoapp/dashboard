import { Server } from 'lucide-react';
import { TopIpAggregateCard } from '@/components/dashboard/TopIpAggregateCard';
import type { DashboardFailureReportsApi } from '@/types/api';

export function FailureSourcesCard({ reports }: { reports?: DashboardFailureReportsApi }) {
  return (
    <TopIpAggregateCard
      title="Reported sources"
      tooltip="The IP addresses behind the most failure reports this period"
      icon={<Server className="h-4 w-4" />}
      items={reports?.sources.map(({ ip, count, domains: _domains, ...sourceIpInfo }) => ({ sourceIp: ip, count, sourceIpInfo }))}
      emptyMessage="No failure reports with a source IP this period"
      ipHref={(ip) => `/failure-reports?filter.eq.sourceIp=${encodeURIComponent(ip)}`}
    />
  );
}
