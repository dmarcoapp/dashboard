import type { ReactNode } from 'react';
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

const PAGE_SIZES = [5, 10, 25, 50];

interface ListPagerProps {
  page: number;
  pageCount: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  className?: string;
}

/**
 * The page size, the total and the page links under every listing. On a
 * phone the links give way to "page / pages" between the arrows.
 */
export function ListPager({ page, pageCount, pageSize, totalCount, onPageChange, onPageSizeChange, className }: ListPagerProps) {
  const pageLink = (target: number): ReactNode => (
    <PaginationItem key={target}>
      <PaginationLink isActive={target === page} onClick={() => onPageChange(target)} className="cursor-pointer">
        {target}
      </PaginationLink>
    </PaginationItem>
  );

  // The first and last page, and the ones either side of the current one.
  const pageLinks = (): ReactNode[] => {
    const items: ReactNode[] = [pageLink(1)];
    const start = Math.max(2, page - 1);
    const end = Math.min(pageCount - 1, page + 1);
    if (start > 2) items.push(<PaginationItem key="ellipsis-start"><PaginationEllipsis /></PaginationItem>);
    for (let i = start; i <= end; i++) items.push(pageLink(i));
    if (end < pageCount - 1) items.push(<PaginationItem key="ellipsis-end"><PaginationEllipsis /></PaginationItem>);
    items.push(pageLink(pageCount));
    return items;
  };

  return (
    <div className={cn('mt-4 flex flex-col sm:flex-row items-center justify-between gap-4', className)}>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground hidden sm:inline">Items per page:</span>
        <Select value={pageSize.toString()} onValueChange={(value) => onPageSizeChange(parseInt(value, 10))}>
          <SelectTrigger className="w-[70px] h-8" aria-label="Items per page">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAGE_SIZES.map((size) => (
              <SelectItem key={size} value={size.toString()}>
                {size}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-muted-foreground">({totalCount} total)</span>
      </div>
      {pageCount > 1 && (
        <Pagination className="mx-0 w-auto">
          <PaginationContent className="gap-1">
            <PaginationItem>
              <PaginationPrevious
                onClick={() => page > 1 && onPageChange(page - 1)}
                className={`${page <= 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'} h-8 px-2 sm:px-3`}
              />
            </PaginationItem>
            <span className="flex items-center text-sm px-2 sm:hidden">
              {page} / {pageCount}
            </span>
            <div className="hidden sm:flex">{pageLinks()}</div>
            <PaginationItem>
              <PaginationNext
                onClick={() => page < pageCount && onPageChange(page + 1)}
                className={`${page >= pageCount ? 'pointer-events-none opacity-50' : 'cursor-pointer'} h-8 px-2 sm:px-3`}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
}
