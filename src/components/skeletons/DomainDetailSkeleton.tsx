import type { ReactNode } from 'react';
import { Calendar, Clock, Inbox, Info, Mail, Shield } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { BackArrow, Line } from './ListSkeleton';

function SettingBox({ label }: { label: string }) {
  return (
    <div className="space-y-1 p-3 rounded-lg border bg-muted/30">
      <div className="flex items-center gap-2">
        <span className="text-xs md:text-sm font-medium">{label}</span>
        <Info className="h-3.5 w-3.5 text-muted-foreground" />
      </div>
      <Line lineClassName="h-7 md:h-8" className="h-6 w-24" />
      <Line lineClassName="h-4" className="h-3 w-56 max-w-full" />
    </div>
  );
}

function SettingsCard({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <Card className="min-w-0 overflow-hidden">
      <CardHeader className="p-4 md:p-6">
        <CardTitle className="flex items-center gap-2 text-base md:text-lg">
          <Shield className="h-4 w-4 md:h-5 md:w-5" /> {title}
        </CardTitle>
        <p className="text-xs md:text-sm text-muted-foreground">{description}</p>
      </CardHeader>
      <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
        <div className="grid gap-3 md:gap-4">{children}</div>
      </CardContent>
    </Card>
  );
}

/** A domain while it loads. */
export function DomainDetailSkeleton() {
  return (
    <div className="space-y-4 min-w-0 max-w-full overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 min-w-0">
        <div className="flex items-start gap-3 md:gap-4">
          <BackArrow className="mt-1" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-1">
              <Line lineClassName="h-7 md:h-9" className="h-7 w-48" />
              <Skeleton className="h-6 w-36 rounded-full" />
            </div>
            <div className="flex flex-col gap-1 text-muted-foreground">
              {[Inbox, Clock, Calendar].map((Icon, i) => (
                <span key={i} className="flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
                  <Line className="w-56" />
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Skeleton className="h-9 w-24 sm:w-36" />
          <Skeleton className="h-9 w-10 sm:w-24" />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground mr-1">Reports about this domain:</span>
        <Skeleton className="h-9 w-28 sm:w-44" />
        <Skeleton className="h-9 w-24 sm:w-40" />
        <Skeleton className="h-9 w-20 sm:w-36" />
      </div>

      <Card className="min-w-0 max-w-full overflow-hidden">
        <CardHeader className="p-4 md:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Shield className="h-5 w-5 shrink-0" />
              <div>
                <CardTitle className="text-base md:text-lg">DMARC Record</CardTitle>
                <CardDescription className="text-xs md:text-sm">Current DMARC configuration for this domain</CardDescription>
              </div>
            </div>
            <Skeleton className="h-9 w-10 sm:w-36 shrink-0" />
          </div>
        </CardHeader>
        <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
          {/* A record with report addresses wraps onto a second line. */}
          <Skeleton className="h-11 md:h-[72px] w-full rounded-lg" />
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 min-w-0">
        <SettingsCard title="Policy Settings" description="How receiving servers should handle messages that fail DMARC.">
          <SettingBox label="Domain Policy (p)" />
          <SettingBox label="Subdomain Policy (sp)" />
          <SettingBox label="Policy Coverage (pct)" />
        </SettingsCard>
        <SettingsCard title="Alignment Settings" description="How strictly identifiers must match.">
          <SettingBox label="DKIM Alignment" />
          <SettingBox label="SPF Alignment" />
        </SettingsCard>
      </div>

      <Card className="min-w-0 max-w-full overflow-hidden">
        <CardHeader className="p-4 md:p-6">
          <div className="flex items-center gap-3">
            <Mail className="h-4 w-4 md:h-5 md:w-5 shrink-0" />
            <div>
              <CardTitle className="text-base md:text-lg">Reporting Configuration</CardTitle>
              <CardDescription className="text-xs md:text-sm">Where DMARC reports are sent</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
          <div className="grid gap-4 md:grid-cols-2 min-w-0">
            {['Aggregate Reports (rua)', 'Failure Reports (ruf)'].map((label) => (
              <div key={label} className="min-w-0">
                <h4 className="font-medium text-sm md:text-base mb-2">{label}</h4>
                <Skeleton className="h-7 w-full rounded" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
