import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { TableHead } from '@/components/ui/table';
import { cn } from '@/lib/utils';

export type SortDirection = 'asc' | 'desc';

export interface ListSort {
  field: string;
  direction: SortDirection;
}

interface SortableHeadProps {
  field: string;
  sort: ListSort;
  onSort: (field: string, direction: SortDirection) => void;
  /**
   * The direction a first click sorts in: descending for dates and numbers,
   * so the newest and largest come first, ascending for text.
   */
  firstDirection: SortDirection;
  align?: 'left' | 'center' | 'right';
  className?: string;
  children: ReactNode;
}

/**
 * A column header that sorts its listing: the first click sorts the column in
 * its first direction, every further click turns it round.
 */
export function SortableHead({ field, sort, onSort, firstDirection, align = 'left', className, children }: SortableHeadProps) {
  const isActive = sort.field === field;
  const handleClick = () => {
    if (isActive) {
      onSort(field, sort.direction === 'asc' ? 'desc' : 'asc');
    } else {
      onSort(field, firstDirection);
    }
  };

  return (
    <TableHead
      className={cn(
        'font-semibold cursor-pointer hover:bg-muted/80 select-none',
        align === 'center' && 'text-center',
        align === 'right' && 'text-right',
        className,
      )}
      onClick={handleClick}
      aria-sort={isActive ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      <div className={cn('flex items-center', align === 'center' && 'justify-center', align === 'right' && 'justify-end')}>
        {children}
        {!isActive ? (
          <ArrowUpDown className="ml-1 h-4 w-4 text-muted-foreground/50" />
        ) : sort.direction === 'asc' ? (
          <ArrowUp className="ml-1 h-4 w-4" />
        ) : (
          <ArrowDown className="ml-1 h-4 w-4" />
        )}
      </div>
    </TableHead>
  );
}
