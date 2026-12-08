import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, Loader2, Search, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { DateTimeDisplay } from '@/components/ui/datetime-display';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LoadError } from '@/components/LoadError';
import { DeleteConfirmDialog } from '@/components/reports/DeleteConfirmDialog';
import { ExportMenu } from '@/components/reports/ExportMenu';
import { ListPager } from '@/components/reports/ListPager';
import { ReportsFilterPanel } from '@/components/reports/ReportsFilterPanel';
import { channelFilter, TEXT_OPERATORS, type DateFields, type FilterConfig, type QuickFilter } from '@/lib/report-filters';
import { ReportsPageSkeleton } from '@/components/skeletons';
import { useRowSelection } from '@/hooks/use-row-selection';
import { toast } from '@/hooks/use-toast';
import { useUrlFilters } from '@/hooks/use-url-filters';
import { ApiError } from '@/lib/api-client';
import { momentFiltersToUtc } from '@/lib/list-query';
import { useDisplayTimezone } from '@/lib/timezone';
import { cn } from '@/lib/utils';
import { failureReportsService } from '@/services/failure-reports-service';
import type { FailureReportApi, FailureReportsResponse } from '@/types/failure-report';

type SortField = 'reportedDomain' | 'sourceIp' | 'authFailure' | 'arrivalDate' | 'receivedAt';

const DOMAIN_FILTER = 'reportedDomain';

const options = (values: string[]) => values.map((value) => ({ value, label: value }));

const FILTER_CONFIGS: FilterConfig[] = [
  { field: DOMAIN_FILTER, label: 'Domain', type: 'text', operators: TEXT_OPERATORS },
  { field: 'sourceIp', label: 'Source IP', type: 'text', operators: TEXT_OPERATORS },
  { field: 'originalFrom', label: 'From', type: 'text', operators: TEXT_OPERATORS },
  // The values RFC 6591 defines, and dmarc from RFC 7489.
  {
    field: 'authFailure',
    label: 'Failure',
    type: 'select',
    operators: [{ value: 'eq', label: 'Is' }, { value: 'neq', label: 'Is not' }],
    options: options(['dmarc', 'spf', 'signature', 'bodyhash', 'revoked', 'adsp']),
  },
  {
    field: 'deliveryResult',
    label: 'Delivery',
    type: 'select',
    operators: [{ value: 'eq', label: 'Is' }, { value: 'neq', label: 'Is not' }],
    options: options(['delivered', 'spam', 'policy', 'reject', 'other']),
  },
  { field: 'fromAddress', label: 'Reported by', type: 'text', operators: TEXT_OPERATORS },
  channelFilter('source'),
];

const QUICK_FILTERS: QuickFilter[] = [
  { label: 'Delivered anyway', filters: [{ field: 'deliveryResult', operator: 'eq', value: 'delivered' }] },
  { label: 'Failed DMARC', filters: [{ field: 'authFailure', operator: 'eq', value: 'dmarc' }] },
];

// A failure report is about one moment, so the range is on when it arrived here.
const DATE_FIELDS: DateFields = {
  start: { field: 'receivedAt', operator: 'gte' },
  end: { field: 'receivedAt', operator: 'lte' },
};

export default function FailureReportsPage() {
  const navigate = useNavigate();
  const urlFilters = useUrlFilters({ defaultSort: { field: 'receivedAt', direction: 'desc' } });
  const { filters, sort, pagination, setSort, setPage, setPageSize, setFilter, removeFilter, getFilterValue, filtersToApiFormat } = urlFilters;
  const displayTimezone = useDisplayTimezone();
  const [data, setData] = useState<FailureReportsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FailureReportApi | null>(null);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const domainSearch = getFilterValue(DOMAIN_FILTER, 'contains') ?? '';
  const [search, setSearch] = useState(domainSearch);

  const visibleIds = useMemo(() => data?.items.map((report) => report.id) ?? [], [data?.items]);
  const selection = useRowSelection(visibleIds);
  const { keepOnly } = selection;

  // Follow the URL when a filter badge is removed or the page is opened from a link.
  useEffect(() => {
    setSearch((current) => (current.trim() === domainSearch ? current : domainSearch));
  }, [domainSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = search.trim();
      if (trimmed === domainSearch) return;
      if (trimmed) {
        setFilter({ field: DOMAIN_FILTER, operator: 'contains', value: trimmed });
      } else {
        removeFilter(DOMAIN_FILTER, 'contains');
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [domainSearch, removeFilter, search, setFilter]);

  const apiFilters = useCallback(() => momentFiltersToUtc(filtersToApiFormat(), 'receivedAt', displayTimezone), [displayTimezone, filtersToApiFormat]);

  // Only the latest request may set the list.
  const latestRequest = useRef(0);

  const fetchReports = useCallback(async () => {
    const request = ++latestRequest.current;
    setIsLoading(true);
    setLoadFailed(false);
    try {
      const response = await failureReportsService.getReports({
        page: pagination.page,
        pageSize: pagination.pageSize,
        filter: apiFilters(),
        sort: { [sort.field]: sort.direction },
      });
      if (request !== latestRequest.current) return;
      if (pagination.page > Math.max(1, response.meta.pageCount)) {
        setPage(Math.max(1, response.meta.pageCount));
        return;
      }
      setData(response);
      keepOnly(response.items.map((report) => report.id));
    } catch (error) {
      if (request !== latestRequest.current) return;
      console.error('Failed to fetch failure reports:', error);
      setLoadFailed(true);
    } finally {
      if (request === latestRequest.current) setIsLoading(false);
    }
  }, [apiFilters, keepOnly, pagination.page, pagination.pageSize, setPage, sort.direction, sort.field]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports, filters]);

  const handleSort = (field: SortField) => {
    setSort(field, sort.field === field && sort.direction === 'desc' ? 'asc' : 'desc');
  };

  const sortableHead = (field: SortField, label: string) => (
    <TableHead className="font-semibold cursor-pointer hover:bg-muted/80 select-none" onClick={() => handleSort(field)}>
      <div className="flex items-center">
        {label}
        {sort.field !== field ? (
          <ArrowUpDown className="ml-1 h-4 w-4 text-muted-foreground/50" />
        ) : sort.direction === 'asc' ? (
          <ArrowUp className="ml-1 h-4 w-4" />
        ) : (
          <ArrowDown className="ml-1 h-4 w-4" />
        )}
      </div>
    </TableHead>
  );

  const deleteFailed = (error: unknown) =>
    toast({
      variant: 'destructive',
      title: 'Failed to delete',
      description: error instanceof ApiError ? error.message : 'An error occurred.',
    });

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await failureReportsService.deleteReport(deleteTarget.id);
      selection.remove(deleteTarget.id);
      setDeleteTarget(null);
      await fetchReports();
      toast({ title: 'Report deleted' });
    } catch (error) {
      deleteFailed(error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selection.selectedIds.length === 0) return;
    setIsDeleting(true);
    try {
      const result = await failureReportsService.deleteReports(selection.selectedIds);
      setIsBulkDeleteOpen(false);
      selection.clear();
      await fetchReports();
      toast({ title: `${result.deletedCount} reports deleted` });
    } catch (error) {
      deleteFailed(error);
    } finally {
      setIsDeleting(false);
    }
  };

  const failure = (report: FailureReportApi) =>
    report.authFailure ? <Badge variant="destructive" className="font-normal">{report.authFailure}</Badge> : <span className="text-muted-foreground">-</span>;

  const checkboxClass = 'border-muted-foreground/50 data-[state=checked]:border-muted-foreground data-[state=checked]:bg-muted-foreground data-[state=checked]:text-background';

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Failure Reports</h1>
          <p className="text-sm md:text-base text-muted-foreground">
            Messages sent in your domains' name that failed DMARC, one report each
          </p>
        </div>
        <ExportMenu
          rows="Reports"
          title="Download the reports the current filters select"
          onExport={(format) => failureReportsService.exportReports(format, apiFilters())}
        />
      </div>

      <Card>
        <CardHeader className="p-4 md:p-6">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row gap-4 justify-between">
              <CardTitle className="text-lg md:text-xl">All Failure Reports</CardTitle>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search domains..." value={search} onChange={(event) => setSearch(event.target.value)} className="pl-10" />
              </div>
            </div>
            <ReportsFilterPanel
              urlFilters={urlFilters}
              showQuickSearch={false}
              filterConfigs={FILTER_CONFIGS}
              quickFilters={QUICK_FILTERS}
              dateFields={DATE_FIELDS}
              dateLabel="Received"
              actions={(
                <div className="h-9 min-w-[190px] flex items-center justify-end gap-2">
                  {selection.selectedIds.length > 0 && (
                    <Button variant="destructive" size="sm" onClick={() => setIsBulkDeleteOpen(true)} disabled={isDeleting}>
                      {isDeleting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
                      Delete {selection.selectedIds.length} selected
                    </Button>
                  )}
                </div>
              )}
            />
          </div>
        </CardHeader>
        <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
          {isLoading && !data ? (
            <ReportsPageSkeleton />
          ) : loadFailed ? (
            <LoadError message="The failure reports could not be loaded." onRetry={fetchReports} />
          ) : (
            <div className="animate-fade-in">
              <div className="block md:hidden space-y-3">
                {data?.items.map((report) => (
                  <div
                    key={report.id}
                    onClick={() => navigate(`/failure-reports/${report.id}`)}
                    className="p-4 rounded-lg border bg-card cursor-pointer hover:bg-muted/50 transition-colors space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Checkbox
                          checked={selection.isSelected(report.id)}
                          onCheckedChange={(checked) => selection.toggle(report.id, Boolean(checked))}
                          onClick={(event) => event.stopPropagation()}
                          disabled={isDeleting}
                          className={checkboxClass}
                          aria-label="Select report"
                        />
                        <span className="font-medium truncate">{report.reportedDomain ?? 'Unknown domain'}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {failure(report)}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={(event) => {
                            event.stopPropagation();
                            setDeleteTarget(report);
                          }}
                          disabled={isDeleting}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                    {report.originalSubject && <div className="text-sm truncate">{report.originalSubject}</div>}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="font-mono">{report.sourceIp ?? '-'}</span>
                      <DateTimeDisplay date={report.arrivalDate ?? report.receivedAt} />
                    </div>
                  </div>
                ))}
                {data?.items.length === 0 && <div className="text-center text-muted-foreground py-8">No failure reports found</div>}
              </div>

              <div className="hidden md:block">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow className="hover:bg-muted/50 border-b-2">
                      <TableHead className="w-[44px]">
                        <Checkbox
                          checked={selection.headerState}
                          onCheckedChange={(checked) => selection.toggleAllVisible(Boolean(checked))}
                          disabled={isDeleting || visibleIds.length === 0}
                          className={checkboxClass}
                          aria-label="Select all visible reports"
                        />
                      </TableHead>
                      {sortableHead('reportedDomain', 'Domain')}
                      {sortableHead('authFailure', 'Failure')}
                      {sortableHead('sourceIp', 'Source IP')}
                      <TableHead className="font-semibold">From and subject</TableHead>
                      <TableHead className="font-semibold">Delivery</TableHead>
                      {sortableHead('arrivalDate', 'Arrived')}
                      <TableHead className="text-right font-semibold">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.items.map((report) => (
                      <TableRow key={report.id} className="cursor-pointer" onClick={() => navigate(`/failure-reports/${report.id}`)}>
                        <TableCell onClick={(event) => event.stopPropagation()}>
                          <Checkbox
                            checked={selection.isSelected(report.id)}
                            onCheckedChange={(checked) => selection.toggle(report.id, Boolean(checked))}
                            disabled={isDeleting}
                            className={checkboxClass}
                            aria-label="Select report"
                          />
                        </TableCell>
                        <TableCell className="font-bold">{report.reportedDomain ?? '-'}</TableCell>
                        <TableCell>{failure(report)}</TableCell>
                        <TableCell className="font-mono text-xs">{report.sourceIp ?? '-'}</TableCell>
                        <TableCell className="max-w-[320px]">
                          <div className="truncate text-sm">{report.originalFrom ?? report.originalMailFrom ?? '-'}</div>
                          {report.originalSubject && <div className="truncate text-xs text-muted-foreground">{report.originalSubject}</div>}
                        </TableCell>
                        <TableCell className={cn('text-sm', report.deliveryResult === 'delivered' && 'text-yellow-500')}>{report.deliveryResult ?? '-'}</TableCell>
                        <TableCell className="text-sm"><DateTimeDisplay date={report.arrivalDate ?? report.receivedAt} /></TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-1" onClick={(event) => event.stopPropagation()}>
                            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" disabled={isDeleting} onClick={() => setDeleteTarget(report)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => navigate(`/failure-reports/${report.id}`)}>
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {data?.items.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center text-muted-foreground py-8">No failure reports found</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              <ListPager
                page={pagination.page}
                pageCount={data?.meta.pageCount ?? 1}
                pageSize={pagination.pageSize}
                totalCount={data?.meta.totalCount ?? 0}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <DeleteConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete failure report?"
        description="This action cannot be undone."
        confirmLabel="Delete report"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />

      <DeleteConfirmDialog
        open={isBulkDeleteOpen}
        onOpenChange={setIsBulkDeleteOpen}
        title="Delete selected failure reports?"
        description={`This will permanently remove ${selection.selectedIds.length} selected report(s).`}
        confirmLabel="Delete selected"
        isLoading={isDeleting}
        onConfirm={handleBulkDelete}
      />
    </div>
  );
}
