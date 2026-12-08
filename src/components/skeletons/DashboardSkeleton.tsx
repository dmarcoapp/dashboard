import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

// The heading of a report type's section: title and description on the
// left, the link to its list on the right, over a rule.
function SectionHeaderSkeleton() {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b pb-2">
      <div className="flex items-center gap-1.5">
        <Skeleton className="h-4 w-4" />
        <div className="space-y-1">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72 max-w-[60vw]" />
        </div>
      </div>
      <Skeleton className="h-4 w-28" />
    </div>
  );
}

// A card with a title, an icon, and a chart or list, such as top senders.
function PanelCardSkeleton() {
  return (
    <Card className="h-[260px] md:h-[280px] flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-9 rounded-lg" />
      </CardHeader>
      <CardContent className="flex-1">
        <Skeleton className="h-full w-full" />
      </CardContent>
    </Card>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-8 min-w-0">
      {/* When reports last arrived, and how many of each type the period brought */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 [&>*]:h-5">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-56" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </CardHeader>
            <CardContent className="space-y-3">
              <Skeleton className="h-9 w-20" />
              <div className="space-y-1.5">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex h-5 items-center justify-between">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Aggregate reports */}
      <section className="space-y-3">
        <SectionHeaderSkeleton />

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} className="h-[168px] md:h-[176px] flex flex-col">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-9 w-9 rounded-lg" />
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-end">
                <Skeleton className="h-9 w-24" />
                <Skeleton className="h-3 w-32 mt-2" />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Domains */}
        <Card>
          <CardHeader className="pb-3">
            <Skeleton className="h-4 w-20" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-10 w-full" />
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </CardContent>
        </Card>

        {/* Message volume */}
        <Card>
          <CardHeader className="pb-3">
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-[250px] md:h-[375px] w-full" />
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <PanelCardSkeleton key={i} />
          ))}
        </div>
      </section>

      {/* Failure reports, then SMTP TLS reports */}
      {Array.from({ length: 2 }).map((_, i) => (
        <section key={i} className="space-y-3">
          <SectionHeaderSkeleton />
          <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, j) => (
              <PanelCardSkeleton key={j} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
