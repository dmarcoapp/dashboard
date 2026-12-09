import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock3, Download, Globe, Loader2, MailWarning, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DateTimeDisplay } from '@/components/ui/datetime-display';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { LoadError } from '@/components/LoadError';
import { DeleteConfirmDialog } from '@/components/reports/DeleteConfirmDialog';
import { ReportSourceBadge } from '@/components/reports/ReportSourceBadge';
import { FailureReportDetailSkeleton } from '@/components/skeletons';
import { toast } from '@/hooks/use-toast';
import { ApiError } from '@/lib/api-client';
import { failureReportsService } from '@/services/failure-reports-service';
import type { FailureReportApi } from '@/types/failure-report';

function Row({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <TableRow>
      <TableCell className="w-1/3 text-muted-foreground align-top">{label}</TableCell>
      <TableCell className={mono ? 'font-mono text-xs break-all whitespace-pre-wrap' : 'break-all'}>{value ?? '-'}</TableCell>
    </TableRow>
  );
}

export default function FailureReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [report, setReport] = useState<FailureReportApi | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchReport = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setLoadFailed(false);
    try {
      setReport(await failureReportsService.getReport(id));
    } catch (error) {
      console.error('Failed to fetch failure report:', error);
      setLoadFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const download = async () => {
    if (!report) return;
    setIsDownloading(true);
    try {
      await failureReportsService.downloadRaw(report.id);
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
      await failureReportsService.deleteReport(report.id);
      toast({ title: 'Report deleted' });
      navigate('/failure-reports');
    } catch (error) {
      toast({ variant: 'destructive', title: 'Failed to delete report', description: error instanceof ApiError ? error.message : 'An error occurred.' });
      setIsDeleting(false);
    }
  };

  if (isLoading) return <FailureReportDetailSkeleton />;
  if (loadFailed || !report) {
    return <LoadError message="The failure report could not be loaded." onRetry={fetchReport} />;
  }

  const fields = Object.entries(report.fields ?? {});

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <Button variant="ghost" size="icon" asChild className="shrink-0">
            <Link to="/failure-reports" aria-label="Back to failure reports"><ArrowLeft className="h-5 w-5" /></Link>
          </Button>
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2">
              <MailWarning className="h-5 w-5 shrink-0" />
              <span className="truncate">{report.reportedDomain ?? 'Failure report'}</span>
              {report.authFailure && <Badge variant="destructive" className="font-normal">{report.authFailure}</Badge>}
            </h1>
            {report.originalSubject && <p className="text-sm text-muted-foreground break-all">{report.originalSubject}</p>}
            <div className="inline-flex items-center gap-1 text-xs md:text-sm text-muted-foreground">
              <Clock3 className="h-3.5 w-3.5 shrink-0" />
              Received: <DateTimeDisplay date={report.receivedAt} />
              <ReportSourceBadge source={report.source} className="ml-1" />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start shrink-0">
          {report.domainId && (
            <Button variant="outline" size="sm" onClick={() => navigate(`/domains/${report.domainId}`)}>
              <Globe className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">View Domain</span>
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={download} disabled={isDownloading} title="The report email as it arrived, the message that failed included">
            {isDownloading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
            .eml
          </Button>
          <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Delete</span>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="p-4 md:p-6"><CardTitle className="text-lg">The message that failed</CardTitle></CardHeader>
        <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
          <Table>
            <TableBody>
              <Row label="Source IP" value={report.sourceIp} mono />
              <Row label="From" value={report.originalFrom} />
              <Row label="Envelope from" value={report.originalMailFrom} />
              <Row label="Recipient" value={report.originalRcptTo} />
              <Row label="Arrived" value={report.arrivalDate ? <DateTimeDisplay date={report.arrivalDate} /> : null} />
              <Row label="Delivery result" value={report.deliveryResult} />
              <Row label="Reported by" value={`${report.fromAddress}${report.userAgent ? ` (${report.userAgent})` : ''}`} />
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {fields.length > 0 && (
        <Card>
          <CardHeader className="p-4 md:p-6"><CardTitle className="text-lg">Report fields</CardTitle></CardHeader>
          <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
            <Table>
              <TableBody>
                {fields.map(([name, values]) => (
                  <Row key={name} label={name} value={values.join('\n')} mono />
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {report.originalHeaders && (
        <Card>
          <CardHeader className="p-4 md:p-6"><CardTitle className="text-lg">Headers of the message that failed</CardTitle></CardHeader>
          <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
            <pre className="max-h-[60vh] overflow-auto rounded-md border bg-muted p-3 font-mono text-xs whitespace-pre-wrap break-all">{report.originalHeaders}</pre>
          </CardContent>
        </Card>
      )}

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete failure report?"
        description="This action cannot be undone."
        confirmLabel="Delete report"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
