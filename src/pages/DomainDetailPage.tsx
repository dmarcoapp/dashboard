import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Mail, Clock, Calendar, Inbox, XCircle, Info, Copy, Check, FileText, Lock, MailWarning, RefreshCw, Trash2, CloudOff, Wrench } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { TouchTooltip } from '@/components/ui/touch-tooltip';
import { domainsService } from '@/services/domains-service';
import { ApiError } from '@/lib/api-client';
import { parseApiDate } from '@/lib/date-utils';
import { toast } from '@/hooks/use-toast';
import { parseDmarcRecord, getPolicyDescription, getAlignmentDescription, getFailureOptionsDescription } from '@/lib/dmarc-parser';
import { DateTimeDisplay } from '@/components/ui/datetime-display';
import { DomainDetailSkeleton } from '@/components/skeletons';
import { InactiveDomainBadge } from '@/components/domains/InactiveDomainBadge';
import { DeleteDomainDialog } from '@/components/domains/DeleteDomainDialog';
import { DmarcRecordBuilderDialog } from '@/components/domains/DmarcRecordBuilderDialog';
import type { DomainApi, ProtectionLevel } from '@/types/domain';

// The backend refuses a new check for this long after the last one.
const CHECK_COOLDOWN_MS = 60_000;

/**
 * The three kinds of report about the domain, each list filtered to it.
 */
function ReportLinks({ domain }: { domain: string }) {
  const name = encodeURIComponent(domain);
  const links = [
    { to: `/reports?filter.eq.domain=${name}`, icon: FileText, label: 'Aggregate Reports', short: 'Aggregate' },
    { to: `/failure-reports?filter.eq.reportedDomain=${name}`, icon: MailWarning, label: 'Failure Reports', short: 'Failure' },
    { to: `/tls-reports?filter.eq.policies.policyDomain=${name}`, icon: Lock, label: 'TLS Reports', short: 'TLS' },
  ];

  return (
    <>
      {links.map(({ to, icon: Icon, label, short }) => (
        <Button key={to} variant="outline" size="sm" asChild>
          <Link to={to}>
            <Icon className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">{label}</span>
            <span className="sm:hidden">{short}</span>
          </Link>
        </Button>
      ))}
    </>
  );
}

export default function DomainDetailPage() {
  const { domain: domainId } = useParams<{ domain: string }>();
  const navigate = useNavigate();
  const [domain, setDomain] = useState<DomainApi | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [checking, setChecking] = useState(false);
  // When the button may be used again, on this browser's clock. The minute is
  // timed here rather than compared with the server's lastChecked, so a
  // browser clock that is off does not keep the button grey or free it early.
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const coolingDown = cooldownUntil !== null && cooldownUntil > now;

  // Wake up once when the cooldown ends, so the button comes back on its own.
  useEffect(() => {
    if (cooldownUntil === null || cooldownUntil <= Date.now()) return;
    const timer = setTimeout(() => setNow(Date.now()), cooldownUntil - Date.now() + 100);
    return () => clearTimeout(timer);
  }, [cooldownUntil]);

  const startCooldown = (ms: number) => {
    const current = Date.now();
    setNow(current);
    setCooldownUntil(current + ms);
  };

  useEffect(() => {
    const fetchDomain = async () => {
      if (!domainId) return;
      
      setLoading(true);
      setError(null);
      try {
        const response = await domainsService.getDomainById(domainId);
        setDomain(response);
        // A check that ran moments ago still holds the button, for at most
        // a minute from now.
        const lastCheckedAt = parseApiDate(response.lastChecked)?.getTime();
        if (lastCheckedAt !== undefined) {
          startCooldown(Math.min(CHECK_COOLDOWN_MS, Math.max(0, lastCheckedAt + CHECK_COOLDOWN_MS - Date.now())));
        }
      } catch (err) {
        setError('Failed to load domain details');
        console.error('Error fetching domain:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDomain();
  }, [domainId]);

  const handleCopyRecord = async () => {
    if (domain?.dmarcRecord) {
      await navigator.clipboard.writeText(domain.dmarcRecord);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCheck = async () => {
    if (!domain) return;
    setChecking(true);
    try {
      const updated = await domainsService.checkDomain(domain.id);
      setDomain(updated);
      startCooldown(CHECK_COOLDOWN_MS);
      toast({
        title: 'Domain checked',
        // A domain missing from DNS keeps the record DMARCo saw last.
        description: updated.missingSince
          ? 'The domain was not found in DNS.'
          : updated.dmarcRecord ? 'The DMARC record was read again from DNS.' : 'No DMARC record was found in DNS.',
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        // Checked in the meantime, by the schedule or another tab.
        const seconds = err.retryAfter ?? CHECK_COOLDOWN_MS / 1000;
        startCooldown(seconds * 1000);
        toast({ title: 'Checked less than a minute ago', description: `Try again in ${seconds} seconds.` });
      } else {
        toast({ title: 'Could not check the domain', description: 'Try again later.', variant: 'destructive' });
      }
    } finally {
      setChecking(false);
    }
  };

  const parsedRecord = domain?.dmarcRecord ? parseDmarcRecord(domain.dmarcRecord) : null;

  const PolicyStrengthBadge = ({ level }: { level: ProtectionLevel }) => {
    switch (level) {
      case 'strong':
        return <Badge className="text-md font-bold bg-green-500/10 text-green-600 border-green-500/20 hover:bg-green-500/20 w-fit">Strong Protection</Badge>;
      case 'moderate':
        return <Badge className="text-md font-bold bg-yellow-500/10 text-yellow-600 border-yellow-500/20 hover:bg-yellow-500/20 w-fit">Moderate Protection</Badge>;
      default:
        return <Badge className="text-md font-bold bg-red-500/10 text-red-600 border-red-500/20 hover:bg-red-500/20 w-fit">Weak Protection</Badge>;
    }
  };


  if (loading) {
    return <DomainDetailSkeleton />;
  }

  if (error || !domain) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => navigate('/domains')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Domains
        </Button>
        <Card>
          <CardContent className="py-12 text-center text-destructive">
            {error || 'Domain not found'}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 min-w-0 max-w-full overflow-hidden animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 min-w-0">
        <div className="flex items-start gap-3 md:gap-4">
          <Button variant="ghost" size="icon" className="shrink-0 mt-1" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-1">
              <h1 className="text-xl md:text-3xl font-bold tracking-tight truncate">{domain.domain}</h1>
              <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
                <PolicyStrengthBadge level={domain.protectionLevel} />
                <InactiveDomainBadge domain={domain} className="text-md" />
              </div>
            </div>
            <div className="flex flex-col gap-1 text-xs md:text-sm text-muted-foreground">
              <span className="flex items-center gap-2">
                <Inbox className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
                <span className="truncate">Last report: {domain.lastReportAt ? <DateTimeDisplay date={domain.lastReportAt} /> : 'None yet'}</span>
              </span>
              <span className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
                <span className="truncate">Last checked: {domain.lastChecked ? <DateTimeDisplay date={domain.lastChecked} /> : 'Never'}</span>
              </span>
              <span className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
                <span className="truncate">First seen: {domain.createdAt ? <DateTimeDisplay date={domain.createdAt} /> : '-'}</span>
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            disabled={checking || coolingDown}
            title={coolingDown ? 'Checked less than a minute ago' : 'Read the DMARC record from DNS again'}
            onClick={handleCheck}
          >
            <RefreshCw className={`h-4 w-4 mr-2${checking ? ' animate-spin' : ''}`} />
            <span className="hidden sm:inline">Check Again</span>
            <span className="sm:hidden">Check</span>
          </Button>
          <DeleteDomainDialog
            domain={domain}
            onDeleted={() => navigate('/domains', { replace: true })}
            trigger={
              <Button variant="outline" size="sm" className="text-destructive hover:text-destructive">
                <Trash2 className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Delete</span>
                <span className="sr-only sm:hidden">Delete</span>
              </Button>
            }
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground mr-1">Reports about this domain:</span>
        <ReportLinks domain={domain.domain || ''} />
      </div>

      {domain.inactiveSince && (
        <div className="flex items-start gap-3 rounded-lg border bg-muted/50 p-4 text-sm">
          <CloudOff className="h-5 w-5 shrink-0 text-muted-foreground mt-0.5" />
          <div className="space-y-1">
            <p className="font-medium">This domain looks inactive</p>
            <p className="text-muted-foreground">
              The daily check has found no trace of it in DNS since{' '}
              {domain.missingSince ? <DateTimeDisplay date={domain.missingSince} /> : 'three days ago'}, so it
              may have expired or been deleted. It turns active again when a check finds it. If you no longer need it,
              delete it with its reports.
            </p>
          </div>
        </div>
      )}

      {/* DMARC Record Overview */}
      <Card className="min-w-0 max-w-full overflow-hidden">
        <CardHeader className="p-4 md:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Shield className="h-5 w-5 shrink-0" />
              <div>
                <CardTitle className="text-base md:text-lg">DMARC Record</CardTitle>
                <CardDescription className="text-xs md:text-sm">Current DMARC configuration for this domain</CardDescription>
              </div>
            </div>
            {domain.domain && (
              <DmarcRecordBuilderDialog
                domain={domain.domain}
                record={domain.dmarcRecord}
                trigger={(
                  <Button variant="outline" size="sm" className="shrink-0">
                    <Wrench className="h-4 w-4 sm:mr-2" />
                    <span className="hidden sm:inline">{domain.dmarcRecord ? 'Change record' : 'Build record'}</span>
                  </Button>
                )}
              />
            )}
          </div>
        </CardHeader>
        <CardContent className="p-4 md:p-6 pt-0 md:pt-0 space-y-4">
          {domain.dmarcRecord ? (
            <>
              <div className="relative max-w-full overflow-hidden">
                <div className="max-w-full overflow-x-auto rounded-lg bg-muted">
                  <pre className="p-3 pr-12 md:p-4 md:pr-12 text-xs md:text-sm font-mono whitespace-nowrap md:whitespace-pre-wrap md:break-words w-max md:w-full min-w-max md:min-w-0">
                    {domain.dmarcRecord}
                  </pre>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-2 right-2 h-8 w-8 bg-muted/80"
                  onClick={handleCopyRecord}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </>
          ) : (
            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-center">
              <XCircle className="h-6 w-6 md:h-8 md:w-8 text-destructive mx-auto mb-2" />
              <p className="font-medium text-destructive text-sm md:text-base">No DMARC Record Found</p>
              <p className="text-xs md:text-sm text-muted-foreground mt-1">
                This domain does not have a DMARC record configured.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {parsedRecord && (
        <>
          {/* Policy & Alignment Settings */}
          <div className="grid gap-4 md:grid-cols-2 min-w-0">
            {/* Policy Settings Card */}
            <Card className="min-w-0 overflow-hidden">
              <CardHeader className="p-4 md:p-6">
                <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                  <Shield className="h-4 w-4 md:h-5 md:w-5" /> Policy Settings
                </CardTitle>
                <p className="text-xs md:text-sm text-muted-foreground">
                  How receiving servers should handle messages that fail DMARC.
                </p>
              </CardHeader>
              <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
                <div className="grid gap-3 md:gap-4">
                  {/* Domain Policy */}
                  <div className="space-y-1 p-3 rounded-lg border bg-muted/30">
                    <div className="flex items-center gap-2">
                      <span className="text-xs md:text-sm font-medium">Domain Policy (p)</span>
                      <TouchTooltip
                        content={<p>What receivers should do with emails that fail DMARC checks.</p>}
                        side="top"
                        className="max-w-xs"
                      >
                        <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                      </TouchTooltip>
                    </div>
                    <div className="text-xl md:text-2xl font-bold">
                      <span className={parsedRecord.p === 'reject' ? 'text-success' : parsedRecord.p === 'quarantine' ? 'text-warning' : 'text-destructive'}>
                        {parsedRecord.p === 'reject' ? 'Reject' : parsedRecord.p === 'quarantine' ? 'Quarantine' : 'None'}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {getPolicyDescription(parsedRecord.p)}
                    </p>
                  </div>

                  {/* Subdomain Policy */}
                  <div className="space-y-1 p-3 rounded-lg border bg-muted/30">
                    <div className="flex items-center gap-2">
                      <span className="text-xs md:text-sm font-medium">Subdomain Policy (sp)</span>
                      <TouchTooltip
                        content={<p>{!parsedRecord.sp ? 'Inherits from domain policy when not specified.' : 'Policy applied to subdomains.'}</p>}
                        side="top"
                        className="max-w-xs"
                      >
                        <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                      </TouchTooltip>
                    </div>
                    <div className="text-xl md:text-2xl font-bold">
                      <span className={(parsedRecord.sp || parsedRecord.p) === 'reject' ? 'text-success' : (parsedRecord.sp || parsedRecord.p) === 'quarantine' ? 'text-warning' : 'text-destructive'}>
                        {(parsedRecord.sp || parsedRecord.p) === 'reject' ? 'Reject' : (parsedRecord.sp || parsedRecord.p) === 'quarantine' ? 'Quarantine' : 'None'}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {getPolicyDescription(parsedRecord.sp || parsedRecord.p)}
                    </p>
                  </div>

                  {/* Policy Coverage */}
                  <div className="space-y-1 p-3 rounded-lg border bg-muted/30">
                    <div className="flex items-center gap-2">
                      <span className="text-xs md:text-sm font-medium">Policy Coverage (pct)</span>
                      <TouchTooltip
                        content={<p>Percentage of messages to which the policy applies.</p>}
                        side="top"
                        className="max-w-xs"
                      >
                        <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                      </TouchTooltip>
                    </div>
                    <div className="text-xl md:text-2xl font-bold">
                      <span className={(parsedRecord.pct ?? 100) === 100 ? 'text-success' : (parsedRecord.pct ?? 100) >= 50 ? 'text-warning' : 'text-destructive'}>
                        {parsedRecord.pct ?? 100}%
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {(parsedRecord.pct ?? 100) === 100 ? 'Full enforcement on all emails.' : `Policy applies to ${parsedRecord.pct}% of emails.`}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Alignment Settings Card */}
            <Card className="min-w-0 overflow-hidden">
              <CardHeader className="p-4 md:p-6">
                <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                  <Shield className="h-4 w-4 md:h-5 md:w-5" /> Alignment Settings
                </CardTitle>
                <p className="text-xs md:text-sm text-muted-foreground">
                  How strictly identifiers must match.
                </p>
              </CardHeader>
              <CardContent className="p-4 md:p-6 pt-0 md:pt-0">
                <div className="grid gap-3 md:gap-4">
                  {/* DKIM Alignment */}
                  <div className="space-y-1 p-3 rounded-lg border bg-muted/30">
                    <div className="flex items-center gap-2">
                      <span className="text-xs md:text-sm font-medium">DKIM Alignment</span>
                      <TouchTooltip
                        content={<p>How strictly DKIM domain must match the From domain.</p>}
                        side="top"
                        className="max-w-xs"
                      >
                        <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                      </TouchTooltip>
                    </div>
                    <div className="text-xl md:text-2xl font-bold">
                      <span className={parsedRecord.adkim === 's' ? 'text-success' : 'text-warning'}>
                        {parsedRecord.adkim === 's' ? 'Strict' : 'Relaxed'}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {getAlignmentDescription(parsedRecord.adkim)}
                    </p>
                  </div>

                  {/* SPF Alignment */}
                  <div className="space-y-1 p-3 rounded-lg border bg-muted/30">
                    <div className="flex items-center gap-2">
                      <span className="text-xs md:text-sm font-medium">SPF Alignment</span>
                      <TouchTooltip
                        content={<p>How strictly SPF domain must match the From domain.</p>}
                        side="top"
                        className="max-w-xs"
                      >
                        <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                      </TouchTooltip>
                    </div>
                    <div className="text-xl md:text-2xl font-bold">
                      <span className={parsedRecord.aspf === 's' ? 'text-success' : 'text-warning'}>
                        {parsedRecord.aspf === 's' ? 'Strict' : 'Relaxed'}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {getAlignmentDescription(parsedRecord.aspf)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Reporting Configuration */}
          <Card className="min-w-0 max-w-full overflow-hidden">
            <CardHeader className="p-4 md:p-6">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 md:h-5 md:w-5 shrink-0" />
                <div>
                  <CardTitle className="text-base md:text-lg">Reporting Configuration</CardTitle>
                  <CardDescription className="text-xs md:text-sm">Where DMARC reports are sent</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4 md:p-6 pt-0 md:pt-0 space-y-4">
              <div className="grid gap-4 md:grid-cols-2 min-w-0">
                <div className="min-w-0 overflow-hidden">
                  <h4 className="font-medium text-sm md:text-base mb-2">Aggregate Reports (rua)</h4>
                  {parsedRecord.rua && parsedRecord.rua.length > 0 ? (
                    <ul className="space-y-1">
                      {parsedRecord.rua.map((uri, idx) => (
                        <li key={idx} className="bg-muted rounded overflow-hidden max-w-full">
                          <div className="max-w-full overflow-x-auto">
                            <div className="text-xs md:text-sm font-mono px-2 py-1 whitespace-nowrap md:whitespace-normal md:break-all w-max md:w-full min-w-max md:min-w-0">
                              {uri}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs md:text-sm text-muted-foreground">Not configured</p>
                  )}
                </div>
                
                <div className="min-w-0 overflow-hidden">
                  <h4 className="font-medium text-sm md:text-base mb-2">Failure Reports (ruf)</h4>
                  {parsedRecord.ruf && parsedRecord.ruf.length > 0 ? (
                    <ul className="space-y-1">
                      {parsedRecord.ruf.map((uri, idx) => (
                        <li key={idx} className="bg-muted rounded overflow-hidden max-w-full">
                          <div className="max-w-full overflow-x-auto">
                            <div className="text-xs md:text-sm font-mono px-2 py-1 whitespace-nowrap md:whitespace-normal md:break-all w-max md:w-full min-w-max md:min-w-0">
                              {uri}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs md:text-sm text-muted-foreground">Not configured</p>
                  )}
                </div>
              </div>

              {(parsedRecord.fo || parsedRecord.ri) && (
                <>
                  <Separator />
                  <div className="grid gap-4 md:grid-cols-2">
                    {parsedRecord.fo && (
                      <div>
                        <h4 className="font-medium text-sm md:text-base mb-1">Failure Reporting Options (fo)</h4>
                        <p className="text-xs md:text-sm text-muted-foreground">
                          {getFailureOptionsDescription(parsedRecord.fo)}
                        </p>
                      </div>
                    )}
                    {parsedRecord.ri && (
                      <div>
                        <h4 className="font-medium text-sm md:text-base mb-1">Reporting Interval (ri)</h4>
                        <p className="text-xs md:text-sm text-muted-foreground">
                          {parsedRecord.ri} seconds ({Math.round(parsedRecord.ri / 3600)} hours)
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
