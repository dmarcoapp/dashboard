import { Lock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { BackArrow, BadgeSkeleton, Line } from './ListSkeleton';

const TOTALS = ['Successful sessions', 'Failed sessions', 'Success rate'];

/** A TLS report while it loads. */
export function TlsReportDetailSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <BackArrow iconClassName="h-5 w-5" />
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2">
              <Lock className="h-5 w-5 shrink-0" />
              <span className="truncate">TLS report</span>
            </h1>
            <Line className="w-44 max-w-full" />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <Line className="w-24" />
              <Line className="w-48" />
              <Line className="w-36" />
            </div>
            <Line className="w-64 max-w-full" />
          </div>
        </div>
        <div className="flex items-center gap-2 self-start shrink-0">
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-9 w-10 sm:w-24" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {TOTALS.map((label) => (
          <Card key={label}>
            <CardHeader className="p-4 pb-2">
              <CardDescription>{label}</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <Line lineClassName="h-8" className="h-6 w-20" />
            </CardContent>
          </Card>
        ))}
      </div>

      {Array.from({ length: 2 }).map((_, i) => (
        <Card key={i}>
          <CardHeader className="p-4 md:p-6">
            <div className="flex flex-wrap items-center gap-2 h-7">
              <Skeleton className="h-5 w-32" />
              <BadgeSkeleton className="w-20" />
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <Line className="w-24" />
              <Line className="w-16" />
              <Line className="w-28" />
            </div>
          </CardHeader>
          <CardContent className="p-4 md:p-6 pt-0 md:pt-0 space-y-4">
            <Line className="w-72 max-w-full" />
            <Skeleton className="h-[106px] w-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
