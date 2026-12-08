import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useIsMobile } from '@/hooks/use-mobile';
import { getPolicyDescription } from '@/lib/dmarc-parser';
import {
  composeDmarcRecord,
  fieldsFromRecord,
  hasReportAddress,
  type Alignment,
  type DmarcRecordFields,
  type Policy,
} from '@/lib/dmarc-builder';
import { intakeService } from '@/services/intake-service';
import type { IntakeAddressApi } from '@/types/api';

interface DmarcRecordBuilderDialogProps {
  domain: string;
  // The record the domain publishes now, if any.
  record: string | null;
  trigger: React.ReactNode;
}

// One DNS TXT string holds 255 characters; a longer value is split in two,
// which most DNS providers do on their own.
const TXT_STRING_LIMIT = 255;

export function DmarcRecordBuilderDialog({ domain, record, trigger }: DmarcRecordBuilderDialogProps) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [addresses, setAddresses] = useState<IntakeAddressApi[] | null>(null);
  const [fields, setFields] = useState<DmarcRecordFields | null>(null);
  const [ruaText, setRuaText] = useState('');

  // Each opening starts again from the record in DNS, with the first report
  // address DMARCo reads added when the record does not list one of them.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setFields(null);
    intakeService
      .getAddresses()
      .catch(() => [] as IntakeAddressApi[])
      .then((list) => {
        if (cancelled) return;
        setAddresses(list);
        const current = fieldsFromRecord(record, null);
        const alreadyListed = list.some((candidate) => hasReportAddress(current.rua, candidate.address));
        const initial = fieldsFromRecord(record, alreadyListed ? null : list[0]?.address ?? null);
        setFields(initial);
        setRuaText(initial.rua.join('\n'));
      });
    return () => {
      cancelled = true;
    };
  }, [open, record]);

  const rua = useMemo(() => ruaText.split(/[\n,]/).map((uri) => uri.trim()).filter(Boolean), [ruaText]);
  const composed = fields ? composeDmarcRecord({ ...fields, rua }) : null;
  const sendsToDmarco = (addresses ?? []).some((candidate) => hasReportAddress(rua, candidate.address));
  const invalidUris = rua.filter((uri) => !/^(mailto:[^@\s]+@[^@\s]+|https?:\/\/\S+)$/i.test(uri));

  const update = (change: Partial<DmarcRecordFields>) => setFields((previous) => (previous ? { ...previous, ...change } : previous));

  const handleCopy = async () => {
    if (!composed) return;
    await navigator.clipboard.writeText(composed);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const title = 'Build a DMARC record';
  const description = (
    <>
      {record ? 'Starts from the record ' : 'A new record for '}
      <span className="font-medium text-foreground break-all">{domain}</span>
      {record ? ' publishes now' : ''}. Copy the result into the TXT record at{' '}
      <code className="bg-muted px-1.5 py-0.5 rounded text-foreground break-all">_dmarc.{domain}</code>.
    </>
  );

  const policySelect = (id: string, value: Policy | '', onChange: (value: Policy | '') => void, inherit?: string) => (
    <Select value={value === '' ? 'inherit' : value} onValueChange={(next) => onChange(next === 'inherit' ? '' : (next as Policy))}>
      <SelectTrigger id={id}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {inherit && <SelectItem value="inherit">{inherit}</SelectItem>}
        <SelectItem value="none">none: monitor only</SelectItem>
        <SelectItem value="quarantine">quarantine: send to spam</SelectItem>
        <SelectItem value="reject">reject: block failing mail</SelectItem>
      </SelectContent>
    </Select>
  );

  const alignmentSelect = (id: string, value: Alignment, onChange: (value: Alignment) => void) => (
    <Select value={value} onValueChange={(next) => onChange(next as Alignment)}>
      <SelectTrigger id={id}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="r">relaxed: subdomains align</SelectItem>
        <SelectItem value="s">strict: the exact domain only</SelectItem>
      </SelectContent>
    </Select>
  );

  const content = !fields ? (
    <p className="text-sm text-muted-foreground">Loading the report addresses...</p>
  ) : (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="builder-p">Policy (p)</Label>
          {policySelect('builder-p', fields.p, (value) => update({ p: value === '' ? 'none' : value }))}
          <p className="text-xs text-muted-foreground">{getPolicyDescription(fields.p)}</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="builder-sp">Subdomain policy (sp)</Label>
          {policySelect('builder-sp', fields.sp, (value) => update({ sp: value }), 'Same as p')}
        </div>
        <div className="space-y-2">
          <Label htmlFor="builder-adkim">DKIM alignment (adkim)</Label>
          {alignmentSelect('builder-adkim', fields.adkim, (value) => update({ adkim: value }))}
        </div>
        <div className="space-y-2">
          <Label htmlFor="builder-aspf">SPF alignment (aspf)</Label>
          {alignmentSelect('builder-aspf', fields.aspf, (value) => update({ aspf: value }))}
        </div>
        <div className="space-y-2">
          <Label htmlFor="builder-pct">Share of failing mail the policy applies to (pct)</Label>
          <Input
            id="builder-pct"
            type="number"
            min={0}
            max={100}
            value={fields.pct}
            onChange={(event) => {
              const pct = Number.parseInt(event.target.value, 10);
              update({ pct: Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : 100 });
            }}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="builder-rua">Aggregate report addresses (rua), one per line</Label>
        <Textarea id="builder-rua" rows={3} className="font-mono text-xs" value={ruaText} onChange={(event) => setRuaText(event.target.value)} />
        {addresses?.length === 0 ? (
          <p className="text-xs text-destructive">
            DMARCo has no report address yet. Give a mailbox its report address on the{' '}
            <Link to="/platform?tab=intake" onClick={() => setOpen(false)} className="underline underline-offset-4">
              Platform page
            </Link>
            , under Report intake.
          </p>
        ) : !sendsToDmarco && (
          <p className="text-xs text-destructive">
            None of these is an address DMARCo reads, so its reports would not reach DMARCo.
          </p>
        )}
        {invalidUris.length > 0 && (
          <p className="text-xs text-destructive">
            Not a mailto: or https: address: <span className="font-mono break-all">{invalidUris.join(', ')}</span>
          </p>
        )}
      </div>

      {fields.extra.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Kept as they are: <span className="font-mono">{fields.extra.map(([tag]) => tag).join(', ')}</span>.
        </p>
      )}

      <div className="space-y-2">
        <Label>Record value</Label>
        <div className="relative">
          <pre className="rounded-lg bg-muted p-3 pr-12 text-xs font-mono whitespace-pre-wrap break-all">{composed}</pre>
          <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-8 w-8" onClick={handleCopy} aria-label="Copy the record">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </Button>
        </div>
        {composed && composed.length > TXT_STRING_LIMIT && (
          <p className="text-xs text-muted-foreground">
            Longer than {TXT_STRING_LIMIT} characters: if your DNS provider asks, split it into two quoted strings.
          </p>
        )}
        {composed === record?.trim() && <p className="text-xs text-muted-foreground">The same as the record in DNS.</p>}
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent className="max-h-[90vh]">
          <DrawerHeader className="text-left">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription>{description}</DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto px-4 pb-6">{content}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  );
}
