import { useEffect, useState } from 'react';
import { statsService } from '@/services/stats-service';
import { StatCard } from '@/components/dashboard/StatCard';
import { ComplianceCard } from '@/components/dashboard/ComplianceCard';
import { NewDomainsCard } from '@/components/dashboard/NewDomainsCard';
import { DashboardSection } from '@/components/dashboard/DashboardSection';
import { DomainsTableCard } from '@/components/dashboard/DomainsTableCard';
import { IntakeStatusBar } from '@/components/dashboard/IntakeStatusBar';
import { ReportTotalsCard } from '@/components/dashboard/ReportTotalsCard';
import { NewDomainsListCard } from '@/components/dashboard/NewDomainsListCard';
import { TopOffendersCard } from '@/components/dashboard/TopOffendersCard';
import { TopSendersCard } from '@/components/dashboard/TopSendersCard';
import { TopReportingOrganizationsCard } from '@/components/dashboard/TopReportingOrganizationsCard';
import { SourceCountryDistributionCard } from '@/components/dashboard/SourceCountryDistributionCard';
import { TlsDeliveryCard } from '@/components/dashboard/TlsDeliveryCard';
import { FailureReportsCard } from '@/components/dashboard/FailureReportsCard';
import { FailureTypesCard } from '@/components/dashboard/FailureTypesCard';
import { FailureSourcesCard } from '@/components/dashboard/FailureSourcesCard';
import { TlsFailureReasonsCard } from '@/components/dashboard/TlsFailureReasonsCard';
import { TlsPoliciesCard } from '@/components/dashboard/TlsPoliciesCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TouchTooltip } from '@/components/ui/touch-tooltip';
import { Button } from '@/components/ui/button';
import { DashboardSkeleton } from '@/components/skeletons';
import { LoadError } from '@/components/LoadError';
import { useIsMobile } from '@/hooks/use-mobile';
import { Mail, CheckCircle, ShieldAlert, Info, MailX } from 'lucide-react';
import { comparisonLabel, formatDayRange } from '@/lib/dashboard-period';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, ReferenceLine, Legend } from 'recharts';

import type { DashboardApi } from '@/types/api';

// Keeps Y-axis labels short enough for the axis width: 1400 shows as 1.4K.
const compactNumber = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

const PERIOD_OPTIONS = [7, 14, 30, 90] as const;
const PERIOD_STORAGE_KEY = 'dashboard-period-days';
const TICK_DAY_STEP: Record<number, number> = {
  7: 1,
  14: 2,
  90: 10,
};
const formatChartDate = (value: string): string => {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
};

const parseIsoDateUtc = (value: string): Date => new Date(`${value}T00:00:00Z`);

const toIsoDateUtc = (date: Date): string => date.toISOString().slice(0, 10);

const getStoredPeriod = (): number => {
  const stored = localStorage.getItem(PERIOD_STORAGE_KEY);
  if (stored) {
    const parsed = parseInt(stored, 10);
    if (PERIOD_OPTIONS.includes(parsed as typeof PERIOD_OPTIONS[number])) {
      return parsed;
    }
  }
  return 7;
};

export default function DashboardPage() {
  const isMobile = useIsMobile();
  const [stats, setStats] = useState<DashboardApi | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [periodDays, setPeriodDays] = useState<number>(getStoredPeriod);

  const handlePeriodChange = (days: number) => {
    setPeriodDays(days);
    localStorage.setItem(PERIOD_STORAGE_KEY, days.toString());
  };

  useEffect(() => {
    const fetchStats = async () => {
      setIsLoading(true);
      setLoadFailed(false);
      try {
        const data = await statsService.getStats(periodDays);
        setStats(data);
      } catch (error) {
        console.error('Failed to fetch stats:', error);
        // Numbers from another period, or zeros, would read as real results.
        setStats(null);
        setLoadFailed(true);
      } finally {
        setIsLoading(false);
      }
    };
    fetchStats();
  }, [periodDays, reloadKey]);

  // Transform messageCountByDate/threatCountByDate objects to array for the chart
  const chartData = (() => {
    const messageByDate = stats?.messageCountByDate ?? {};
    const threatByDate = stats?.threatCountByDate ?? {};
    const failedDeliveredByDate = stats?.failedDeliveredCountByDate ?? {};
    const dateKeys = Array.from(
      new Set([...Object.keys(messageByDate), ...Object.keys(threatByDate), ...Object.keys(failedDeliveredByDate)])
    ).sort();

    if (dateKeys.length === 0) {
      return [];
    }

    const fullDateRange: string[] = [];
    const start = parseIsoDateUtc(dateKeys[0]);
    const end = parseIsoDateUtc(dateKeys[dateKeys.length - 1]);

    for (let cursor = new Date(start); cursor <= end; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
      fullDateRange.push(toIsoDateUtc(cursor));
    }

    return fullDateRange.map((date) => ({
      date,
      messages: messageByDate[date] ?? 0,
      failedDelivered: failedDeliveredByDate[date] ?? 0,
      blocked: threatByDate[date] ?? 0,
    }));
  })();

  const xAxisTicks = (() => {
    const step = periodDays === 30 ? (isMobile ? 5 : 3) : periodDays === 90 && isMobile ? 15 : (TICK_DAY_STEP[periodDays] ?? 1);
    const ticks = chartData
      .filter((_, index) => index % step === 0)
      .map((item) => item.date);

    const lastDate = chartData[chartData.length - 1]?.date;
    if (lastDate && ticks[ticks.length - 1] !== lastDate) {
      ticks.push(lastDate);
    }

    return ticks;
  })();

  const period = stats?.period ?? null;
  // A period reaching back past report retention has nothing fair to compare with.
  const comparable = period?.comparable ?? true;
  const comparison = comparisonLabel(period);
  const trendOf = (trend: number | undefined) => (comparable ? trend : undefined);
  const hasMessages = (stats?.messageCount ?? 0) > 0;
  const reports = stats?.reports ?? {
    aggregate: { count: 0, trend: 0 },
    tls: { count: 0, trend: 0 },
    failure: { count: 0, trend: 0 },
  };
  const intake = stats?.intake ?? null;
  const tlsSessions = (stats?.tls.successfulSessions ?? 0) + (stats?.tls.failedSessions ?? 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            {period
              ? <>
                  {formatDayRange(period.start, period.end, true)} (UTC), compared with {formatDayRange(period.previousStart, period.previousEnd)}
                </>
              : 'Gain an overview of who is sending emails using your domains'}
          </p>
        </div>
        <div className="flex gap-2">
          {PERIOD_OPTIONS.map((days) => (
            <Button
              key={days}
              variant={periodDays === days ? 'default' : 'outline'}
              size="sm"
              onClick={() => handlePeriodChange(days)}
            >
              {days} days
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <DashboardSkeleton />
      ) : loadFailed ? (
        <Card>
          <CardContent>
            <LoadError
              message="The dashboard could not be loaded."
              onRetry={() => setReloadKey((key) => key + 1)}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="animate-fade-in space-y-8 min-w-0">
          <div className="space-y-4">
            <IntakeStatusBar intake={intake} />
            {!comparable && (
              <p className="text-sm text-muted-foreground">
                Reports are deleted after the retention period set on the Platform page, so the days before this period are incomplete and the trends are left out.
              </p>
            )}
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
              <ReportTotalsCard reports={reports} comparable={comparable} comparison={comparison} />
            </div>
          </div>

          <DashboardSection
            title="DMARC aggregate reports"
            description="What receivers saw of the mail sent in your domains' name, by the day each report began"
            link={{ to: '/reports', label: 'All aggregate reports' }}
            empty={!hasMessages && reports.aggregate.count === 0}
            emptyMessage={
              <>
                No aggregate reports in this period.
                {intake?.reportAddress
                  ? <> To get them, each domain's DMARC record needs <code className="font-mono text-foreground">rua=mailto:{intake.reportAddress}</code>.</>
                  : ' To get them, add rua= to each domain\'s DMARC record with the report address on the Platform page.'}
              </>
            }
          >
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 [&>*]:min-w-0">
              <StatCard
                title="Messages"
                value={(stats?.messageCount ?? 0).toLocaleString()}
                trend={trendOf(stats?.messageTrend)}
                icon={<Mail className="h-4 w-4" />}
                description={comparable ? comparison : undefined}
                tooltip="Messages the aggregate reports counted, sent in your domains' name"
              />
              <StatCard
                title="Passed DMARC"
                value={hasMessages ? `${((stats?.passRate ?? 0) * 100).toFixed(1)}%` : '–'}
                trend={hasMessages ? trendOf(stats?.passTrend) : undefined}
                icon={<CheckCircle className="h-4 w-4" />}
                description={hasMessages && comparable ? comparison : undefined}
                tooltip="Share of messages aligned on DKIM or SPF, so DMARC passed"
              />
              <StatCard
                title="Failed, still delivered"
                value={(stats?.failedDeliveredCount ?? 0).toLocaleString()}
                trend={trendOf(stats?.failedDeliveredTrend)}
                icon={<MailX className="h-4 w-4" />}
                description={comparable ? comparison : undefined}
                invertTrend
                tooltip="Messages that failed DMARC and reached the inbox anyway, usually because the policy is p=none. These are the ones to act on"
              />
              <StatCard
                title="Rejected or quarantined"
                value={(stats?.threatsBlockedCount ?? 0).toLocaleString()}
                trend={trendOf(stats?.threatsBlockedTrend)}
                icon={<ShieldAlert className="h-4 w-4" />}
                description={comparable ? comparison : undefined}
                invertTrend
                tooltip="Messages receivers rejected or put in spam. Not always an attack: your own senders without DKIM or SPF set up end up here too"
              />
              <NewDomainsCard
                count={stats?.newDomainCount}
                trend={trendOf(stats?.newDomainTrend)}
                description={comparison}
              />
            </div>

            <DomainsTableCard domains={stats?.domains ?? []} comparable={comparable} />

            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-1.5">
                  <CardTitle className="text-sm font-medium">Message volume</CardTitle>
                  <TouchTooltip
                    content={<p>Messages per day, UTC, with those that failed DMARC and were still delivered, and those receivers rejected or quarantined</p>}
                    side="top"
                    className="max-w-xs"
                  >
                    <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                  </TouchTooltip>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[250px] md:h-[375px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ left: 0, right: 20 }}>
                      <defs>
                        <linearGradient id="colorMessages" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorFailedDelivered" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--warning))" stopOpacity={0.25}/>
                          <stop offset="95%" stopColor="hsl(var(--warning))" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorBlocked" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.25}/>
                          <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis
                        dataKey="date"
                        ticks={xAxisTicks}
                        interval={0}
                        tickFormatter={formatChartDate}
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                      />
                      <YAxis
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        width={40}
                        tickFormatter={(value: number) => compactNumber.format(value)}
                      />
                      <RechartsTooltip
                        labelFormatter={(value) => `${formatChartDate(String(value))} (UTC)`}
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Area type="monotone" dataKey="messages" name="Messages" stroke="hsl(var(--chart-2))" fillOpacity={1} fill="url(#colorMessages)" />
                      <Area type="monotone" dataKey="failedDelivered" name="Failed, still delivered" stroke="hsl(var(--warning))" fillOpacity={1} fill="url(#colorFailedDelivered)" />
                      <Area type="monotone" dataKey="blocked" name="Rejected or quarantined" stroke="hsl(var(--destructive))" fillOpacity={1} fill="url(#colorBlocked)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3 [&>*]:min-w-0">
              <ComplianceCard
                compliance={stats?.compliance}
                complianceTrend={stats?.complianceTrend}
              />
              <TopSendersCard senders={stats?.topSenders} />
              <TopOffendersCard offenders={stats?.topOffenders} />
              <TopReportingOrganizationsCard organizations={stats?.topReportingOrganizations} />
              <SourceCountryDistributionCard items={stats?.sourceCountryDistribution} />
              <NewDomainsListCard domains={stats?.newDomains} />
            </div>
          </DashboardSection>

          <DashboardSection
            title="DMARC failure reports"
            description="Single messages that failed DMARC, by the day each report arrived. Only a few receivers send them"
            link={{ to: '/failure-reports', label: 'All failure reports' }}
            empty={reports.failure.count === 0}
            emptyMessage={
              intake?.lastReceived.failure
                ? 'No failure reports in this period.'
                : 'No failure reports yet. A domain gets them from the receivers that send them once its DMARC record has ruf= pointing at the report address.'
            }
          >
            <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3 [&>*]:min-w-0">
              <FailureReportsCard reports={stats?.failureReports} />
              <FailureTypesCard reports={stats?.failureReports} />
              <FailureSourcesCard reports={stats?.failureReports} />
            </div>
          </DashboardSection>

          <DashboardSection
            title="SMTP TLS reports"
            description="Whether mail servers sending to your domains could encrypt the connection, by the day each report began"
            link={{ to: '/tls-reports', label: 'All TLS reports' }}
            empty={tlsSessions === 0 && reports.tls.count === 0}
            emptyMessage={
              intake?.lastReceived.tls
                ? 'No TLS reports in this period.'
                : 'No TLS reports yet. A domain gets them once it publishes a _smtp._tls TXT record with rua= pointing at the report address.'
            }
          >
            <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3 [&>*]:min-w-0">
              <TlsDeliveryCard tls={stats?.tls} />
              <TlsFailureReasonsCard tls={stats?.tls} />
              <TlsPoliciesCard tls={stats?.tls} />
            </div>
          </DashboardSection>
        </div>
      )}
    </div>
  );
}
