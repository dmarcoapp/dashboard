import type { ReactNode } from 'react';
import { Building2, Calendar, Filter, Globe, HelpCircle, Mail, Server, Shield } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { BackArrow, BadgeSkeleton, Line, ListSkeleton } from './ListSkeleton';

function SummaryCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader className="p-3 md:p-6 pb-2">
        <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground flex items-center gap-2">
          {icon} {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-3 md:p-6 pt-0">{children}</CardContent>
    </Card>
  );
}

const POLICY_FIELDS = ['Policy Action', 'Subdomain', 'Coverage', 'DKIM Align', 'SPF Align'];
const summaryValue = <Line lineClassName="h-7" className="h-5 w-32" />;
const badge = <BadgeSkeleton className="w-12" />;

/** An aggregate report while it loads. */
export function ReportDetailSkeleton() {
  return (
    <div className="space-y-4 overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 min-w-0">
        <div className="flex items-start gap-3 md:gap-4 min-w-0 flex-1">
          <BackArrow className="mt-1" />
          <div className="min-w-0 flex-1 overflow-hidden">
            <h1 className="text-xl md:text-3xl font-bold">Report Details</h1>
            <div className="mt-1 flex flex-col gap-1">
              <Line className="w-64 max-w-full" />
              <Line className="w-56 max-w-full" />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <Skeleton className="h-9 w-24 sm:w-36" />
          <Skeleton className="h-9 w-20 sm:w-40" />
          <Skeleton className="h-9 w-24 sm:w-36" />
        </div>
      </div>

      <div className="grid gap-3 md:gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-4 min-w-0">
        <SummaryCard icon={<Building2 className="h-3.5 w-3.5 md:h-4 md:w-4" />} title="Reporting Organization">
          {summaryValue}
          <Line className="w-40" />
        </SummaryCard>
        <SummaryCard icon={<Globe className="h-3.5 w-3.5 md:h-4 md:w-4" />} title="Domain">
          {summaryValue}
        </SummaryCard>
        <SummaryCard icon={<Calendar className="h-3.5 w-3.5 md:h-4 md:w-4" />} title="Date Range">
          {summaryValue}
        </SummaryCard>
        <SummaryCard icon={<Mail className="h-3.5 w-3.5 md:h-4 md:w-4" />} title="Messages">
          <Line lineClassName="h-7" className="h-5 w-16" />
        </SummaryCard>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="p-4 md:p-6">
          <CardTitle className="flex items-center gap-2 text-base md:text-lg">
            <Shield className="h-4 w-4 md:h-5 md:w-5" /> DMARC Policy Published
          </CardTitle>
          <p className="text-xs md:text-sm text-muted-foreground">
            These were the DMARC settings published in your DNS at the time and evaluated by the receiving server.
          </p>
        </CardHeader>
        <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
          <div className="grid gap-3 md:gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-5 min-w-0">
            {POLICY_FIELDS.map((label) => (
              <div key={label} className="space-y-1 p-3 rounded-lg border bg-muted/30">
                <div className="flex items-center gap-2">
                  <span className="text-xs md:text-sm font-medium">{label}</span>
                  <HelpCircle className="h-3 w-3 md:h-3.5 md:w-3.5 text-muted-foreground" />
                </div>
                <Line lineClassName="h-7 md:h-8" className="h-6 w-24 max-w-full" />
                <div className="hidden md:block">
                  <Line lineClassName="h-4" className="h-3 w-full" />
                  <Line lineClassName="h-4" className="h-3 w-16" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader className="p-4 md:p-6">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                <Server className="h-4 w-4 md:h-5 md:w-5" /> Records
              </CardTitle>
              <Skeleton className="h-9 w-full sm:w-64" />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-xs md:text-sm text-muted-foreground">Disposition:</span>
              <Skeleton className="h-7 w-9 md:w-11" />
              <Skeleton className="h-7 w-11 md:w-14" />
              <Skeleton className="h-7 w-20 md:w-24" />
              <Skeleton className="h-7 w-12 md:w-16" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
          <ListSkeleton
            columns={[
              { label: 'Source IP', cell: <Skeleton className="h-4 w-40" /> },
              { label: 'Count', align: 'right', cell: <Skeleton className="h-4 w-8 ml-auto" /> },
              { label: 'From', cell: <Skeleton className="h-4 w-24" /> },
              { label: 'Disposition', cell: badge },
              { label: 'DKIM Align', cell: badge },
              { label: 'SPF Align', cell: badge },
              { label: 'DKIM Auth', cell: badge },
              { label: 'SPF Auth', cell: badge },
              { label: 'SPF Domain', cell: <Skeleton className="h-4 w-24" /> },
            ]}
            mobileCard={
              <div className="p-3 rounded-lg border bg-card overflow-hidden">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-4 w-20" />
                </div>
                <Skeleton className="h-3 w-48 mb-2" />
                <div className="flex flex-wrap items-center gap-2">
                  {badge}
                  {badge}
                  {badge}
                </div>
              </div>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
