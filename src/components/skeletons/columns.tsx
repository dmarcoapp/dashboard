import { Skeleton } from '@/components/ui/skeleton';
import { CheckboxSkeleton, type SkeletonColumn } from './ListSkeleton';

export const checkboxColumn: SkeletonColumn = {
  headClassName: 'w-[44px]',
  head: <CheckboxSkeleton />,
  cell: <CheckboxSkeleton />,
};

/** The delete and open buttons at the end of a row. */
export const actionsColumn: SkeletonColumn = {
  label: 'Actions',
  align: 'right',
  cell: (
    <div className="flex items-center justify-end gap-1">
      <Skeleton className="h-9 w-10" />
      <Skeleton className="h-9 w-10" />
    </div>
  ),
};
