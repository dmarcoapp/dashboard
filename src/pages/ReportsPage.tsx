import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { reportsService, ReportsQueryParams } from '@/services/reports-service';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { ChevronRight, CheckCircle2, Download, Loader2, Trash2, Search } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import type { ReportApi, ReportsResponse } from '@/types/api';
import { ReportSourceBadge } from '@/components/reports/ReportSourceBadge';
import { ListPager } from '@/components/list/ListPager';
import { SortableHead } from '@/components/list/SortableHead';
import { DeleteConfirmDialog } from '@/components/reports/DeleteConfirmDialog';
import { DateRangeDisplay } from '@/components/ui/datetime-display';
import { cn } from '@/lib/utils';
import { useUrlFilters } from '@/hooks/use-url-filters';
import { useDisplayTimezone } from '@/lib/timezone';
import { periodFiltersToUtc } from '@/lib/list-query';
import { ReportsFilterPanel } from '@/components/reports/ReportsFilterPanel';
import { ReportsPageSkeleton } from '@/components/skeletons';
import { LoadError } from '@/components/LoadError';
import { useIsMobile } from '@/hooks/use-mobile';
import { toast } from '@/hooks/use-toast';
import { ApiError } from '@/lib/api-client';

export default function ReportsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ReportsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedReportIds, setSelectedReportIds] = useState<string[]>([]);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [singleDeleteTarget, setSingleDeleteTarget] = useState<ReportApi | null>(null);
  const [isDeletingSingle, setIsDeletingSingle] = useState(false);
  const [isDeletingBulk, setIsDeletingBulk] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const urlFilters = useUrlFilters({
    defaultSort: { field: 'endDate', direction: 'desc' },
    defaultPageSize: 25,
  });

  const displayTimezone = useDisplayTimezone();
  const { filters, sort, pagination, setSort, setPage, setPageSize, filtersToApiFormat, setFilter, removeFilter, getFilterValue } = urlFilters;
  const isBusyDeleting = isDeletingSingle || isDeletingBulk;

  const currentDomainFilter = getFilterValue('domain', 'contains') ?? '';

  useEffect(() => {
    if (currentDomainFilter !== debouncedSearch) {
      setSearchQuery(currentDomainFilter);
      setDebouncedSearch(currentDomainFilter);
    }
  }, [currentDomainFilter, debouncedSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (debouncedSearch !== searchQuery) {
        setDebouncedSearch(searchQuery);
        const trimmed = searchQuery.trim();
        if (trimmed) {
          setFilter({ field: 'domain', operator: 'contains', value: trimmed });
        } else {
          removeFilter('domain', 'contains');
        }
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [debouncedSearch, removeFilter, searchQuery, setFilter]);

  // The time zone arrives after the first fetch, and the filters can change
  // while a request is out, so only the latest request may set the list.
  const latestRequest = useRef(0);

  const fetchReports = useCallback(async () => {
    const request = ++latestRequest.current;
    setIsLoading(true);
    setLoadFailed(false);
    try {
      const queryParams: ReportsQueryParams = {
        page: pagination.page,
        pageSize: pagination.pageSize,
      };

      const apiFilters = periodFiltersToUtc(filtersToApiFormat(), displayTimezone);
      if (Object.keys(apiFilters).length > 0) {
        queryParams.filter = apiFilters;
      }

      queryParams.sort = { [sort.field]: sort.direction };

      const response = await reportsService.getReports(queryParams);
      if (request !== latestRequest.current) return;
      const pageCount = Math.max(1, response.meta.pageCount);

      if (pagination.page > pageCount) {
        setPage(pageCount);
        return;
      }

      setData(response);
      setSelectedReportIds((prev) => prev.filter((id) => response.items.some((report) => report.id === id)));
    } catch (error) {
      if (request !== latestRequest.current) return;
      console.error('Failed to fetch reports:', error);
      setLoadFailed(true);
    } finally {
      if (request === latestRequest.current) setIsLoading(false);
    }
  }, [displayTimezone, filtersToApiFormat, pagination.page, pagination.pageSize, setPage, sort.direction, sort.field]);

  const toggleReportSelection = (reportId: string, checked: boolean) => {
    setSelectedReportIds((prev) => {
      if (checked) {
        return prev.includes(reportId) ? prev : [...prev, reportId];
      }
      return prev.filter((id) => id !== reportId);
    });
  };

  const visibleReportIds = useMemo(() => data?.items.map((report) => report.id) ?? [], [data?.items]);
  const selectedVisibleCount = useMemo(
    () => visibleReportIds.filter((id) => selectedReportIds.includes(id)).length,
    [visibleReportIds, selectedReportIds]
  );
  const allVisibleSelected = visibleReportIds.length > 0 && selectedVisibleCount === visibleReportIds.length;
  const partiallyVisibleSelected = selectedVisibleCount > 0 && !allVisibleSelected;

  const toggleSelectAllVisible = (checked: boolean) => {
    if (checked) {
      setSelectedReportIds((prev) => {
        const merged = new Set([...prev, ...visibleReportIds]);
        return Array.from(merged);
      });
      return;
    }
    setSelectedReportIds((prev) => prev.filter((id) => !visibleReportIds.includes(id)));
  };

  const handleSingleDelete = async () => {
    if (!singleDeleteTarget) {
      return;
    }

    setIsDeletingSingle(true);
    try {
      await reportsService.deleteReport(singleDeleteTarget.id);
      setSingleDeleteTarget(null);
      setSelectedReportIds((prev) => prev.filter((id) => id !== singleDeleteTarget.id));
      await fetchReports();
      toast({ title: 'Report deleted' });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Failed to delete report',
        description: error instanceof ApiError ? error.message : 'An error occurred.',
      });
    } finally {
      setIsDeletingSingle(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedReportIds.length === 0) {
      return;
    }

    setIsDeletingBulk(true);
    try {
      const result = await reportsService.deleteReports(selectedReportIds);
      setIsBulkDeleteOpen(false);
      setSelectedReportIds([]);
      await fetchReports();
      toast({ title: `${result.deletedCount} reports deleted` });
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) {
        toast({
          variant: 'destructive',
          title: 'One or more selected reports cannot be deleted.',
        });
      } else {
        toast({
          variant: 'destructive',
          title: 'Failed to delete selected reports',
          description: error instanceof ApiError ? error.message : 'An error occurred.',
        });
      }
    } finally {
      setIsDeletingBulk(false);
    }
  };

  const handleExport = async (format: 'csv' | 'json') => {
    setIsExporting(true);
    try {
      await reportsService.exportRecords(format, periodFiltersToUtc(filtersToApiFormat(), displayTimezone));
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'The records could not be exported',
        description: error instanceof ApiError ? error.message : 'An error occurred.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [fetchReports, filters, pagination.page, pagination.pageSize, sort.direction, sort.field]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Aggregate Reports</h1>
          <p className="text-sm md:text-base text-muted-foreground">Daily summaries from mail providers</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="self-start sm:self-auto" disabled={isExporting} title="Download the records of the reports the current filters select">
              {isExporting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
              Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => handleExport('csv')}>Records as CSV</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => handleExport('json')}>Records as JSON</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Card>
        <CardHeader className="p-4 md:p-6">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row gap-4 justify-between">
              <CardTitle className="text-lg md:text-xl">All Aggregate Reports</CardTitle>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Quick search..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <ReportsFilterPanel
              urlFilters={urlFilters}
              showQuickSearch={false}
              actions={(
                <div className="h-9 min-w-[190px] flex items-center justify-end gap-2">
                  {selectedReportIds.length > 0 && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setIsBulkDeleteOpen(true)}
                      disabled={isBusyDeleting}
                    >
                      {isDeletingBulk ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
                      Delete {selectedReportIds.length} selected
                    </Button>
                  )}
                </div>
              )}
            />
          </div>
        </CardHeader>
        <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
          {isLoading ? (
            <ReportsPageSkeleton />
          ) : loadFailed ? (
            <LoadError message="The reports could not be loaded." onRetry={fetchReports} />
          ) : (
            <div className="animate-fade-in">
              {/* Mobile card view */}
              <div className="block md:hidden space-y-3">
                {data?.items.map((report) => (
                  <div 
                    key={report.id}
                    onClick={() => navigate(`/reports/${report.id}`)}
                    className="p-4 rounded-lg border bg-card cursor-pointer hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Checkbox
                          checked={selectedReportIds.includes(report.id)}
                          onCheckedChange={(checked) => toggleReportSelection(report.id, Boolean(checked))}
                          onClick={(e) => e.stopPropagation()}
                          disabled={isBusyDeleting}
                          className="border-muted-foreground/50 data-[state=checked]:border-muted-foreground data-[state=checked]:bg-muted-foreground data-[state=checked]:text-background"
                          aria-label={`Select report ${report.id}`}
                        />
                        <span className="font-medium truncate">{report.domain}</span>
                        {report.isVerified && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSingleDeleteTarget(report);
                          }}
                          disabled={isBusyDeleting}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground mb-2">
                      <span className="min-w-0 truncate"><span className="text-muted-foreground/70">Reported by</span> {report.reportingOrganization}</span>
                      <span className="shrink-0" onClick={(e) => e.stopPropagation()}>
                        <ReportSourceBadge source={report.source} />
                      </span>
                    </div>
                    <div className="flex items-center justify-start text-xs mb-2">
                      <div className="flex items-center gap-3">
                        <span className={cn(
                          "font-medium",
                          report.dmarcCompliance !== null && report.dmarcCompliance >= 0.9 ? "text-green-500" :
                          report.dmarcCompliance !== null && report.dmarcCompliance >= 0.5 ? "text-yellow-500" : "text-red-500"
                        )}>
                          <span className="text-muted-foreground/70 font-normal">DMARC:</span> {report.dmarcCompliance !== null ? `${Math.round(report.dmarcCompliance * 100)}%` : '-'}
                        </span>
                        <span className="text-muted-foreground">{report.sumCount} messages</span>
                      </div>
                    </div>
                    <div className="text-xs mb-2">
                      <span className="text-muted-foreground">
                        <span className="text-muted-foreground/70">Date range:</span>{' '}
                        <DateRangeDisplay startDate={report.beginDate} endDate={report.endDate} />
                      </span>
                    </div>
                  </div>
                ))}
                {(!data?.items || data.items.length === 0) && (
                  <div className="text-center text-muted-foreground py-8">
                    No reports found
                  </div>
                )}
              </div>

              {/* Desktop table view */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow className="hover:bg-muted/50 border-b-2">
                      <TableHead className="w-[44px]">
                        <Checkbox
                          checked={allVisibleSelected ? true : partiallyVisibleSelected ? 'indeterminate' : false}
                          onCheckedChange={(checked) => toggleSelectAllVisible(Boolean(checked))}
                          disabled={isBusyDeleting || visibleReportIds.length === 0}
                          className="border-muted-foreground/50 data-[state=checked]:border-muted-foreground data-[state=checked]:bg-muted-foreground data-[state=checked]:text-background"
                          aria-label="Select all visible reports"
                        />
                      </TableHead>
                      <SortableHead field="domain" sort={sort} onSort={setSort} firstDirection="asc">
                        Domain
                      </SortableHead>
                      <SortableHead field="reportingOrganization" sort={sort} onSort={setSort} firstDirection="asc">
                        Reporting Organization
                      </SortableHead>
                      <TableHead className="font-semibold">Channel</TableHead>
                      <SortableHead field="endDate" sort={sort} onSort={setSort} firstDirection="desc">
                        Date Range
                      </SortableHead>
                      <SortableHead field="dmarcCompliance" sort={sort} onSort={setSort} firstDirection="desc" align="center">
                        DMARC
                      </SortableHead>
                      <SortableHead field="spfCompliance" sort={sort} onSort={setSort} firstDirection="desc" align="center">
                        SPF
                      </SortableHead>
                      <SortableHead field="dkimCompliance" sort={sort} onSort={setSort} firstDirection="desc" align="center">
                        DKIM
                      </SortableHead>
                      <TableHead className="text-center font-semibold">Verified</TableHead>
                      <SortableHead field="sumCount" sort={sort} onSort={setSort} firstDirection="desc" align="right">
                        Messages
                      </SortableHead>
                      <TableHead className="text-right font-semibold">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.items.map((report) => (
                      <TableRow key={report.id} className="cursor-pointer" onClick={() => navigate(`/reports/${report.id}`)}>
                        <TableCell onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={selectedReportIds.includes(report.id)}
                            onCheckedChange={(checked) => toggleReportSelection(report.id, Boolean(checked))}
                            disabled={isBusyDeleting}
                            className="border-muted-foreground/50 data-[state=checked]:border-muted-foreground data-[state=checked]:bg-muted-foreground data-[state=checked]:text-background"
                            aria-label={`Select report ${report.id}`}
                          />
                        </TableCell>
                        <TableCell className="font-bold">{report.domain}</TableCell>
                        <TableCell>{report.reportingOrganization}</TableCell>
                        <TableCell>
                          <ReportSourceBadge source={report.source} />
                        </TableCell>
                        <TableCell className="font-bold">
                          <DateRangeDisplay startDate={report.beginDate} endDate={report.endDate} />
                        </TableCell>
                        <TableCell className="text-center">
                          {report.dmarcCompliance !== null ? (
                            <span className={cn(
                              "font-medium",
                              report.dmarcCompliance >= 0.9 ? "text-green-500" :
                              report.dmarcCompliance >= 0.5 ? "text-yellow-500" : "text-red-500"
                            )}>
                              {Math.round(report.dmarcCompliance * 100)}%
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          {report.spfCompliance !== null ? (
                            <span>{Math.round(report.spfCompliance * 100)}%</span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          {report.dkimCompliance !== null ? (
                            <span>{Math.round(report.dkimCompliance * 100)}%</span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          {report.isVerified ? (
                            <CheckCircle2 className="h-4 w-4 text-success mx-auto" />
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">{report.sumCount}</TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              disabled={isBusyDeleting}
                              onClick={() => setSingleDeleteTarget(report)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => navigate(`/reports/${report.id}`)}>
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {(!data?.items || data.items.length === 0) && (
                      <TableRow>
                        <TableCell colSpan={11} className="text-center text-muted-foreground py-8">
                          No reports found
                        </TableCell>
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
        open={singleDeleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSingleDeleteTarget(null);
          }
        }}
        title="Delete report?"
        description="This action cannot be undone."
        confirmLabel="Delete report"
        isLoading={isDeletingSingle}
        onConfirm={handleSingleDelete}
      />

      <DeleteConfirmDialog
        open={isBulkDeleteOpen}
        onOpenChange={setIsBulkDeleteOpen}
        title="Delete selected reports?"
        description={`This will permanently remove ${selectedReportIds.length} selected report(s).`}
        confirmLabel="Delete selected"
        isLoading={isDeletingBulk}
        onConfirm={handleBulkDelete}
      />
    </div>
  );
}
