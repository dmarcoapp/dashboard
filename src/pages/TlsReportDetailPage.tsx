import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, Calendar, Clock3, Download, Loader2, Lock, Mail, Search, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DateRangeDisplay, DateTimeDisplay } from '@/components/ui/datetime-display';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LoadError } from '@/components/LoadError';
import { DeleteConfirmDialog } from '@/components/reports/DeleteConfirmDialog';
import { ReportSourceBadge } from '@/components/reports/ReportSourceBadge';
import { TlsSuccessRate } from '@/components/reports/TlsSuccessRate';
import { TlsReportDetailSkeleton } from '@/components/skeletons';
import { toast } from '@/hooks/use-toast';
import { ApiError } from '@/lib/api-client';
import { saveTextFile } from '@/lib/list-query';
import { tlsReportsService } from '@/services/tls-reports-service';
import type { TlsReportApi, TlsReportPolicyApi } from '@/types/tls';

// A report with more policies than this gets a search over its domains.
const SEARCH_FROM = 6;

// What each policy type means, in the words of RFC 8460.
const POLICY_TYPES: Record<string, string> = {
  sts: 'MTA-STS',
  tlsa: 'DANE (TLSA)',
  'no-policy-found': 'No policy found',
};

function PolicyCard({ policy }: { policy: TlsReportPolicyApi }) {
  return (
    <Card>
      <CardHeader className="p-4 md:p-6">
        <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
          <span className="font-bold">{policy.policyDomain}</span>
          <Badge variant="outline" className="font-normal">{POLICY_TYPES[policy.policyType] ?? policy.policyType}</Badge>
        </CardTitle>
        <CardDescription className="flex flex-wrap gap-x-4 gap-y-1">
          <span>{policy.successfulSessions.toLocaleString()} successful</span>
          <span className={policy.failedSessions > 0 ? 'text-red-500 font-medium' : undefined}>{policy.failedSessions.toLocaleString()} failed</span>
          <span>Success: <TlsSuccessRate successful={policy.successfulSessions} failed={policy.failedSessions} /></span>
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 md:p-6 pt-0 md:pt-0 space-y-4">
        {policy.mxHosts.length > 0 && (
          <div className="text-sm">
            <span className="text-muted-foreground">MX hosts: </span>
            <span className="font-mono text-xs">{policy.mxHosts.join(', ')}</span>
          </div>
        )}
        {policy.policyStrings.length > 0 && (
          <pre className="rounded-md border bg-muted p-3 font-mono text-xs whitespace-pre-wrap break-all">{policy.policyStrings.join('\n')}</pre>
        )}
        {policy.failureDetails.length > 0 ? (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="font-semibold">Result</TableHead>
                  <TableHead className="font-semibold">Sending MTA</TableHead>
                  <TableHead className="font-semibold">Receiving MX</TableHead>
                  <TableHead className="font-semibold">Reason</TableHead>
                  <TableHead className="text-right font-semibold">Sessions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {policy.failureDetails.map((detail, index) => (
                  <TableRow key={index}>
                    <TableCell><Badge variant="destructive" className="font-normal whitespace-nowrap">{detail.resultType ?? 'unknown'}</Badge></TableCell>
                    <TableCell className="font-mono text-xs">{detail.sendingMtaIp ?? '-'}</TableCell>
                    <TableCell className="text-xs">
                      <div className="font-mono">{detail.receivingMxHostname ?? '-'}</div>
                      {detail.receivingIp && <div className="font-mono text-muted-foreground">{detail.receivingIp}</div>}
                    </TableCell>
                    <TableCell className="text-xs break-all">
                      {detail.failureReasonCode ?? '-'}
                      {detail.additionalInformation && <div className="text-muted-foreground">{detail.additionalInformation}</div>}
                    </TableCell>
                    <TableCell className="text-right">{detail.failedSessionCount.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No failures reported for this policy.</p>
        )}
      </CardContent>
    </Card>
  );
}

export default function TlsReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [report, setReport] = useState<TlsReportApi | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [policySearch, setPolicySearch] = useState('');

  // The domains with failures first, the most failed sessions leading.
  const policies = useMemo(() => {
    const needle = policySearch.trim().toLowerCase();
    return [...(report?.policies ?? [])]
      .filter((policy) => !needle || policy.policyDomain.toLowerCase().includes(needle))
      .sort((a, b) => b.failedSessions - a.failedSessions || a.policyDomain.localeCompare(b.policyDomain));
  }, [policySearch, report?.policies]);
  const policyCount = report?.policies?.length ?? 0;

  const fetchReport = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setLoadFailed(false);
    try {
      setReport(await tlsReportsService.getReport(id));
    } catch (error) {
      console.error('Failed to fetch TLS report:', error);
      setLoadFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const downloadJson = async () => {
    if (!report) return;
    setIsDownloading(true);
    try {
      saveTextFile(await tlsReportsService.getReportJson(report.id), `tls-report-${report.reportId}.json`, 'application/json');
    } catch (error) {
      toast({ variant: 'destructive', title: 'The report could not be downloaded', description: error instanceof ApiError ? error.message : 'An error occurred.' });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDelete = async () => {
    if (!report) return;
    setIsDeleting(true);
    try {
      await tlsReportsService.deleteReport(report.id);
      toast({ title: 'Report deleted' });
      navigate('/tls-reports');
    } catch (error) {
      toast({ variant: 'destructive', title: 'Failed to delete report', description: error instanceof ApiError ? error.message : 'An error occurred.' });
      setIsDeleting(false);
    }
  };

  if (isLoading) return <TlsReportDetailSkeleton />;
  if (loadFailed || !report) {
    return <LoadError message="The TLS report could not be loaded." onRetry={fetchReport} />;
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <Button variant="ghost" size="icon" asChild className="shrink-0">
            <Link to="/tls-reports" aria-label="Back to TLS reports"><ArrowLeft className="h-5 w-5" /></Link>
          </Button>
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2">
              <Lock className="h-5 w-5 shrink-0" />
              <span className="truncate">TLS report</span>
            </h1>
            <p className="text-xs md:text-sm text-muted-foreground font-mono break-all">{report.reportId}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs md:text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{report.organizationName}</span>
              {report.contactInfo && <span className="inline-flex items-center gap-1 break-all"><Mail className="h-3.5 w-3.5" />{report.contactInfo}</span>}
              <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /><DateRangeDisplay startDate={report.beginDate} endDate={report.endDate} /></span>
              <span className="inline-flex items-center gap-1">
                <Clock3 className="h-3.5 w-3.5" />Received: <DateTimeDisplay date={report.receivedAt} />
                <ReportSourceBadge source={report.source} className="ml-1" />
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start shrink-0">
          <Button variant="outline" size="sm" onClick={downloadJson} disabled={isDownloading}>
            {isDownloading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
            JSON
          </Button>
          <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Delete</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="p-4 pb-2"><CardDescription>Successful sessions</CardDescription></CardHeader>
          <CardContent className="p-4 pt-0 text-2xl font-bold">{report.successfulSessions.toLocaleString()}</CardContent>
        </Card>
        <Card>
          <CardHeader className="p-4 pb-2"><CardDescription>Failed sessions</CardDescription></CardHeader>
          <CardContent className={`p-4 pt-0 text-2xl font-bold ${report.failedSessions > 0 ? 'text-red-500' : ''}`}>{report.failedSessions.toLocaleString()}</CardContent>
        </Card>
        <Card>
          <CardHeader className="p-4 pb-2"><CardDescription>Success rate</CardDescription></CardHeader>
          <CardContent className="p-4 pt-0 text-2xl"><TlsSuccessRate successful={report.successfulSessions} failed={report.failedSessions} /></CardContent>
        </Card>
      </div>

      {policyCount >= SEARCH_FROM && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            {policyCount} domains, those with failures first
            {policySearch.trim() && `: ${policies.length} match`}
          </p>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search domains..." value={policySearch} onChange={(event) => setPolicySearch(event.target.value)} className="pl-10" />
          </div>
        </div>
      )}

      {policies.map((policy, index) => (
        <PolicyCard key={`${policy.policyDomain}-${index}`} policy={policy} />
      ))}

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete TLS report?"
        description="This action cannot be undone."
        confirmLabel="Delete report"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
