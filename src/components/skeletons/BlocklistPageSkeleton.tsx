import { Skeleton } from '@/components/ui/skeleton';
import { CheckboxSkeleton, ListSkeleton, MobileCardSkeleton } from './ListSkeleton';
import { checkboxColumn } from './columns';

/** `column` is the header of the pattern column: Sender or Domain. */
export function BlocklistPageSkeleton({ column }: { column: string }) {
  return (
    <ListSkeleton
      columns={[
        checkboxColumn,
        { label: column, sortable: true, cell: <Skeleton className="h-4 w-48" /> },
        { label: 'Created At', sortable: true, cell: <Skeleton className="h-4 w-32" /> },
        { label: 'Actions', align: 'right', cell: <Skeleton className="h-10 w-10 ml-auto" /> },
      ]}
      mobileCard={
        <MobileCardSkeleton>
          <div className="flex items-start justify-between gap-3 mb-2">
            <div className="flex items-start gap-2 min-w-0">
              <CheckboxSkeleton className="mt-0.5" />
              <div className="space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3 w-36" />
              </div>
            </div>
            <Skeleton className="h-10 w-10 shrink-0" />
          </div>
        </MobileCardSkeleton>
      }
    />
  );
}
