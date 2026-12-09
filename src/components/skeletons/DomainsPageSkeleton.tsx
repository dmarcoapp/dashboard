import { Skeleton } from '@/components/ui/skeleton';
import { DateRangeSkeleton, ListSkeleton, MobileCardSkeleton } from './ListSkeleton';
import { actionsColumn } from './columns';

// The dates wrap onto a second line in these narrow columns.
const date = <DateRangeSkeleton />;

export function DomainsPageSkeleton() {
  return (
    <ListSkeleton
      columns={[
        { label: 'Domain', sortable: true, cell: <Skeleton className="h-4 w-40" /> },
        {
          label: 'Protection Level',
          sortable: true,
          cell: (
            <div className="flex items-center gap-1.5">
              <Skeleton className="h-4 w-4 rounded-full" />
              <Skeleton className="h-4 w-12" />
            </div>
          ),
        },
        { label: 'Configured Correctly for DMARCo', cell: <Skeleton className="h-4 w-4 rounded-full" /> },
        { label: 'First seen', sortable: true, cell: date },
        { label: 'Last report', sortable: true, cell: date },
        { label: 'Last Checked', sortable: true, cell: date },
        actionsColumn,
      ]}
      mobileCard={
        <MobileCardSkeleton>
          <div className="flex items-center justify-between gap-2 mb-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-4" />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mb-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-20" />
          </div>
          <div className="space-y-1">
            <Skeleton className="h-3 w-44" />
            <Skeleton className="h-3 w-40" />
          </div>
        </MobileCardSkeleton>
      }
    />
  );
}
