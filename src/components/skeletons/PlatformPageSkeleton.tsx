import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Line } from './ListSkeleton';

const TABS = ['General', 'Report Intake', 'Outgoing Email', 'Notifications', 'AI Access', 'Monitoring'];

/**
 * The settings while they load: the tab bar as it will be, and a card shaped
 * like the General tab, which opens first.
 */
export function PlatformPageSkeleton() {
  return (
    <div className="space-y-4">
      <div className="inline-flex h-auto flex-wrap items-center justify-start rounded-md bg-muted p-1 text-muted-foreground">
        {TABS.map((label) => (
          <span key={label} className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium">
            {label}
          </span>
        ))}
      </div>
      <Card>
        <CardHeader>
          <Line lineClassName="h-8" className="h-6 w-40" />
          <Line className="w-80 max-w-full" />
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Line className="w-32" />
            <Skeleton className="h-10 w-32" />
            <Line className="w-48" />
          </div>
          <div className="space-y-2">
            <Line className="w-24" />
            <Skeleton className="h-10 w-full sm:w-80" />
            <Line className="w-64 max-w-full" />
          </div>
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex items-start justify-between gap-4 rounded-lg border p-4">
              <div className="space-y-2 flex-1">
                <Line className="w-36" />
                <Line className="w-full max-w-lg" />
                <Line className="w-3/4 max-w-md" />
              </div>
              <Skeleton className="h-6 w-11 rounded-full" />
            </div>
          ))}
          <Skeleton className="h-10 w-20" />
        </CardContent>
      </Card>
    </div>
  );
}
