import type { ReactNode } from 'react';
import { ArrowLeft, ArrowUpDown } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

type Align = 'left' | 'center' | 'right';

export interface SkeletonColumn {
  /** The header the loaded table shows, so the columns come out as wide. */
  label?: string;
  sortable?: boolean;
  align?: Align;
  headClassName?: string;
  /** Stands in for the header when it is not text, such as a checkbox. */
  head?: ReactNode;
  cell: ReactNode;
  cellClassName?: string;
}

const alignClass = (align: Align = 'left') => (align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : undefined);

export const CheckboxSkeleton = ({ className }: { className?: string }) => <Skeleton className={cn('h-4 w-4 rounded-sm', className)} />;

/** A badge, such as the channel or a result. */
export const BadgeSkeleton = ({ className }: { className?: string }) => <Skeleton className={cn('h-5 w-14 rounded-full', className)} />;

/** A date range as the tables print it, which wraps onto a second line. */
export const DateRangeSkeleton = () => (
  <div className="space-y-1.5">
    <Skeleton className="h-4 w-20" />
    <Skeleton className="h-4 w-14" />
  </div>
);

/** The page size, the total and the page links, as ListPager lays them out. */
export function ListPagerSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('mt-4 flex flex-col sm:flex-row items-center justify-between gap-4', className)}>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground hidden sm:inline">Items per page:</span>
        <Skeleton className="h-8 w-[70px]" />
        <Skeleton className="h-4 w-16" />
      </div>
    </div>
  );
}

interface ListSkeletonProps {
  columns: SkeletonColumn[];
  /** One card of the phone layout. */
  mobileCard: ReactNode;
  rows?: number;
}

/**
 * A listing while it loads: the cards on a phone, the table with its real
 * headers elsewhere, and the pager under them.
 */
export function ListSkeleton({ columns, mobileCard, rows = 5 }: ListSkeletonProps) {
  return (
    <>
      <div className="block md:hidden space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i}>{mobileCard}</div>
        ))}
      </div>

      <div className="hidden md:block">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow className="hover:bg-muted/50 border-b-2">
              {columns.map((column, i) => (
                <TableHead key={i} className={cn('font-semibold', alignClass(column.align), column.headClassName)}>
                  {column.head ?? (
                    <div
                      className={cn(
                        'flex items-center',
                        column.align === 'center' && 'justify-center',
                        column.align === 'right' && 'justify-end',
                      )}
                    >
                      {column.label}
                      {column.sortable && <ArrowUpDown className="ml-1 h-4 w-4 text-muted-foreground/50" />}
                    </div>
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: rows }).map((_, row) => (
              <TableRow key={row} className="hover:bg-transparent">
                {columns.map((column, i) => (
                  <TableCell key={i} className={cn(alignClass(column.align), column.cellClassName)}>
                    {column.cell}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ListPagerSkeleton />
    </>
  );
}

/** The card frame every listing uses on a phone. */
export function MobileCardSkeleton({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('p-4 rounded-lg border bg-card', className)}>{children}</div>;
}

/** The delete button and the chevron at the top right of a phone card. */
export const MobileCardActionsSkeleton = () => (
  <div className="flex items-center gap-1 shrink-0">
    <Skeleton className="h-8 w-8 rounded-md" />
    <Skeleton className="h-4 w-4" />
  </div>
);

/**
 * A bar in a box as tall as the line of text it stands for, so a
 * paragraph's skeleton takes the paragraph's height.
 */
export const Line = ({ lineClassName = 'h-5', className }: { lineClassName?: string; className?: string }) => (
  <div className={cn('flex items-center', lineClassName)}>
    <Skeleton className={cn('h-4', className)} />
  </div>
);

/** The back arrow of a detail page, which needs no data. */
export const BackArrow = ({ className, iconClassName = 'h-4 w-4' }: { className?: string; iconClassName?: string }) => (
  <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center', className)}>
    <ArrowLeft className={iconClassName} />
  </div>
);
