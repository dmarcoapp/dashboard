import { Skeleton } from '@/components/ui/skeleton';
import { BadgeSkeleton, CheckboxSkeleton, DateRangeSkeleton, ListSkeleton, MobileCardActionsSkeleton, MobileCardSkeleton } from './ListSkeleton';
import { actionsColumn, checkboxColumn } from './columns';

const percent = <Skeleton className="h-4 w-8 mx-auto" />;

export function ReportsPageSkeleton() {
  return (
    <ListSkeleton
      columns={[
        checkboxColumn,
        { label: 'Domain', sortable: true, cell: <Skeleton className="h-4 w-24" /> },
        { label: 'Reporting Organization', sortable: true, cell: <Skeleton className="h-4 w-24" /> },
        { label: 'Channel', cell: <BadgeSkeleton /> },
        { label: 'Date Range', sortable: true, cell: <DateRangeSkeleton /> },
        { label: 'DMARC', sortable: true, align: 'center', cell: percent },
        { label: 'SPF', sortable: true, align: 'center', cell: percent },
        { label: 'DKIM', sortable: true, align: 'center', cell: percent },
        { label: 'Verified', align: 'center', cell: <Skeleton className="h-4 w-4 mx-auto rounded-full" /> },
        { label: 'Messages', sortable: true, align: 'right', cell: <Skeleton className="h-4 w-10 ml-auto" /> },
        actionsColumn,
      ]}
      mobileCard={
        <MobileCardSkeleton>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <CheckboxSkeleton />
              <Skeleton className="h-5 w-36" />
            </div>
            <MobileCardActionsSkeleton />
          </div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <Skeleton className="h-4 w-44" />
            <BadgeSkeleton />
          </div>
          <div className="flex items-center gap-3 mb-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-3 w-48 mb-2" />
        </MobileCardSkeleton>
      }
    />
  );
}

export function FailureReportsPageSkeleton() {
  return (
    <ListSkeleton
      columns={[
        checkboxColumn,
        { label: 'Domain', sortable: true, cell: <Skeleton className="h-4 w-24" /> },
        { label: 'Failure', sortable: true, cell: <BadgeSkeleton className="w-12" /> },
        { label: 'Source IP', sortable: true, cell: <Skeleton className="h-3 w-24" /> },
        {
          label: 'From and subject',
          cellClassName: 'max-w-[320px]',
          cell: (
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-44" />
            </div>
          ),
        },
        { label: 'Delivery', cell: <Skeleton className="h-4 w-12" /> },
        { label: 'Arrived', sortable: true, cell: <Skeleton className="h-4 w-28" /> },
        actionsColumn,
      ]}
      mobileCard={
        <MobileCardSkeleton className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <CheckboxSkeleton />
              <Skeleton className="h-5 w-36" />
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <BadgeSkeleton className="w-12" />
              <MobileCardActionsSkeleton />
            </div>
          </div>
          <Skeleton className="h-4 w-48" />
          <div className="flex items-center gap-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-28" />
          </div>
        </MobileCardSkeleton>
      }
    />
  );
}

export function TlsReportsPageSkeleton() {
  return (
    <ListSkeleton
      columns={[
        checkboxColumn,
        {
          label: 'Domains',
          cellClassName: 'max-w-[360px]',
          cell: (
            <div className="flex flex-wrap gap-1">
              <BadgeSkeleton className="w-20" />
              <BadgeSkeleton className="w-16" />
              <BadgeSkeleton className="w-20" />
            </div>
          ),
        },
        { label: 'Reporting Organization', sortable: true, cell: <Skeleton className="h-4 w-24" /> },
        { label: 'Channel', cell: <BadgeSkeleton /> },
        { label: 'Date Range', sortable: true, cell: <DateRangeSkeleton /> },
        { label: 'Success', align: 'center', cell: <Skeleton className="h-4 w-10 mx-auto" /> },
        { label: 'Successful', sortable: true, align: 'right', cell: <Skeleton className="h-4 w-12 ml-auto" /> },
        { label: 'Failed', sortable: true, align: 'right', cell: <Skeleton className="h-4 w-8 ml-auto" /> },
        actionsColumn,
      ]}
      mobileCard={
        <MobileCardSkeleton className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <CheckboxSkeleton className="mt-0.5" />
              <div className="flex flex-wrap gap-1">
                <BadgeSkeleton className="w-24" />
                <BadgeSkeleton className="w-20" />
              </div>
            </div>
            <MobileCardActionsSkeleton />
          </div>
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-4 w-44" />
            <BadgeSkeleton />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-14" />
            <Skeleton className="h-3 w-28" />
          </div>
        </MobileCardSkeleton>
      }
    />
  );
}
