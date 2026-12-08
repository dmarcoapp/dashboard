import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ChevronRight, CircleCheckBig, CircleX, ShieldCheck, ShieldAlert, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { domainsService } from '@/services/domains-service';
import { DateTimeDisplay } from '@/components/ui/datetime-display';
import { AddDomainDialog } from '@/components/domains/AddDomainDialog';
import { DeleteDomainDialog } from '@/components/domains/DeleteDomainDialog';
import { InactiveDomainBadge } from '@/components/domains/InactiveDomainBadge';
import { TouchTooltip } from '@/components/ui/touch-tooltip';
import { DomainsPageSkeleton } from '@/components/skeletons';
import { ListPager } from '@/components/list/ListPager';
import { SortableHead } from '@/components/list/SortableHead';
import { useUrlFilters } from '@/hooks/use-url-filters';
import type { DomainApi, DomainsResponse, ProtectionLevel } from '@/types/domain';

const getProtectionMeta = (level: ProtectionLevel) => {
  if (level === 'strong') {
    return { label: 'Strong', className: 'text-success', Icon: ShieldCheck };
  }
  if (level === 'moderate') {
    return { label: 'Moderate', className: 'text-warning', Icon: ShieldAlert };
  }
  return { label: 'Weak', className: 'text-destructive', Icon: CircleX };
};

const renderProtectionLevel = (level: ProtectionLevel, iconClassName: string) => {
  const protectionMeta = getProtectionMeta(level);
  return (
    <div className={`inline-flex items-center gap-1.5 ${protectionMeta.className}`}>
      <protectionMeta.Icon className={iconClassName} />
      <span>{protectionMeta.label}</span>
    </div>
  );
};

export default function DomainsPage() {
  const navigate = useNavigate();
  const [domains, setDomains] = useState<DomainApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);

  const { sort, pagination, setSort, setPage, setPageSize } = useUrlFilters({
    defaultSort: { field: 'domain', direction: 'asc' },
    defaultPageSize: 25,
  });
  const currentPage = pagination.page;

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      if (debouncedSearch !== searchQuery) {
        setDebouncedSearch(searchQuery);
        // Reset to page 1 when search changes
        if (searchQuery !== '') {
          setPage(1);
        }
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, debouncedSearch, setPage]);

  useEffect(() => {
    const fetchDomains = async () => {
      setLoading(true);
      setError(null);
      try {
        const filter: Record<string, string> = {};
        if (debouncedSearch) {
          filter['contains:domain'] = debouncedSearch;
        }
        
        const response: DomainsResponse = await domainsService.getDomains({
          page: currentPage,
          pageSize: pagination.pageSize,
          filter: Object.keys(filter).length > 0 ? filter : undefined,
          sort: { [sort.field]: sort.direction },
        });

        // A page past the last one, such as after deleting, shows the last.
        const pageCount = Math.max(1, response.meta.pageCount);
        if (currentPage > pageCount) {
          setPage(pageCount);
          return;
        }

        setDomains(response.items);
        setTotalPages(response.meta.pageCount);
        setTotalCount(response.meta.totalCount);
      } catch (err) {
        setError('Failed to load domains');
        console.error('Error fetching domains:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDomains();
  }, [currentPage, pagination.pageSize, debouncedSearch, setPage, sort.field, sort.direction, refreshKey]);

  const handleDomainDeleted = () => {
    // The last domain of a page leaves the page empty, so step back one.
    if (domains.length === 1 && currentPage > 1) {
      setPage(currentPage - 1);
      return;
    }
    setRefreshKey((key) => key + 1);
  };

  const handleDomainClick = (domain: DomainApi) => {
    navigate(`/domains/${domain.id}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Domains</h1>
          <p className="text-sm md:text-base text-muted-foreground">List of your domains extracted from the DMARC reports</p>
        </div>
        <AddDomainDialog />
      </div>

      <Card>
        <CardHeader className="p-4 md:p-6">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row gap-4 justify-between">
              <CardTitle className="text-lg md:text-xl">All Domains</CardTitle>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Quick search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="h-9" aria-hidden="true" />
          </div>
        </CardHeader>
        <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
          {loading ? (
            <DomainsPageSkeleton />
          ) : error ? (
            <div className="text-center py-12 text-destructive">{error}</div>
          ) : (
            <div className="animate-fade-in">
              {/* Mobile card view */}
              <div className="block md:hidden space-y-3">
                {domains.map((domain) => (
                  <div 
                    key={domain.id}
                    onClick={() => handleDomainClick(domain)}
                    className="p-4 rounded-lg border bg-card cursor-pointer hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium truncate">{domain.domain || 'Unknown'}</span>
                        <InactiveDomainBadge domain={domain} className="shrink-0" />
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      <div className="flex flex-wrap gap-x-4 gap-y-1 mb-2">
                        {renderProtectionLevel(domain.protectionLevel, 'h-3.5 w-3.5')}
                        <div className="flex items-center gap-1.5">
                          <div className={domain.isConfiguredCorrectly ? "text-success" : "text-destructive"}>
                            {domain.isConfiguredCorrectly
                              ? <CircleCheckBig className="h-3.5 w-3.5" />
                              : <CircleX className="h-3.5 w-3.5" />
                            }
                          </div>
                          <span>{domain.isConfiguredCorrectly ? 'Configured' : 'Not configured'}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-muted-foreground/70">Last report:</span>
                        {domain.lastReportAt
                          ? <DateTimeDisplay date={domain.lastReportAt} />
                          : 'None yet'
                        }
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-muted-foreground/70">Checked:</span>
                        {domain.lastChecked 
                          ? <DateTimeDisplay date={domain.lastChecked} />
                          : 'Never'
                        }
                      </div>
                    </div>
                  </div>
                ))}
                {domains.length === 0 && (
                  <div className="text-center text-muted-foreground py-8">
                    {debouncedSearch ? 'No domains match your search' : 'No domains found'}
                  </div>
                )}
              </div>

              {/* Desktop table view */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow className="hover:bg-muted/50 border-b-2">
                      <SortableHead field="domain" sort={sort} onSort={setSort} firstDirection="asc">
                        Domain
                      </SortableHead>
                      <SortableHead field="protectionLevel" sort={sort} onSort={setSort} firstDirection="asc">
                        Protection Level
                      </SortableHead>
                      <TableHead className="font-semibold">Configured Correctly for DMARCo</TableHead>
                      <SortableHead field="createdAt" sort={sort} onSort={setSort} firstDirection="desc">
                        First seen
                      </SortableHead>
                      <SortableHead field="lastReportAt" sort={sort} onSort={setSort} firstDirection="desc">
                        Last report
                      </SortableHead>
                      <SortableHead field="lastChecked" sort={sort} onSort={setSort} firstDirection="desc">
                        Last Checked
                      </SortableHead>
                      <TableHead className="text-right font-semibold">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {domains.map((domain) => (
                        <TableRow 
                          key={domain.id}
                          className="cursor-pointer"
                          onClick={() => handleDomainClick(domain)}
                        >
                          <TableCell className="font-bold">
                            <div className="flex items-center gap-2">
                              <span>{domain.domain || 'Unknown'}</span>
                              <InactiveDomainBadge domain={domain} className="font-normal" />
                            </div>
                          </TableCell>
                          <TableCell>
                            {renderProtectionLevel(domain.protectionLevel, 'h-4 w-4')}
                          </TableCell>
                          <TableCell>
                            <TouchTooltip
                              content={domain.isConfiguredCorrectly ? "Configured correctly" : "Not configured correctly"}
                              side="top"
                            >
                              <div className={`inline-flex ${domain.isConfiguredCorrectly ? "text-success" : "text-destructive"}`}>
                                {domain.isConfiguredCorrectly
                                  ? <CircleCheckBig className="h-4 w-4" />
                                  : <CircleX className="h-4 w-4" />
                                }
                              </div>
                            </TouchTooltip>
                          </TableCell>
                          <TableCell>
                            {domain.createdAt 
                              ? <DateTimeDisplay date={domain.createdAt} />
                              : '-'
                            }
                          </TableCell>
                          <TableCell>
                            {domain.lastReportAt
                              ? <DateTimeDisplay date={domain.lastReportAt} />
                              : 'None yet'
                            }
                          </TableCell>
                          <TableCell>
                            {domain.lastChecked 
                              ? <DateTimeDisplay date={domain.lastChecked} />
                              : 'Never'
                            }
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
                              <DeleteDomainDialog
                                domain={domain}
                                onDeleted={handleDomainDeleted}
                                trigger={
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-destructive hover:text-destructive"
                                    aria-label={`Delete ${domain.domain || 'domain'}`}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                }
                              />
                              <Button variant="ghost" size="sm" onClick={() => handleDomainClick(domain)} aria-label="Open">
                                <ChevronRight className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    {domains.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                          {debouncedSearch ? 'No domains match your search' : 'No domains found'}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              <ListPager
                page={currentPage}
                pageCount={totalPages}
                pageSize={pagination.pageSize}
                totalCount={totalCount}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
