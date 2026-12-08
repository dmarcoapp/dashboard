// Composes a domain's _dmarc TXT record from its tags, starting from the
// record the domain already publishes, so the tags the form does not cover
// (ruf, fo, np, and the rest) stay as they were.

export type Policy = 'none' | 'quarantine' | 'reject';
export type Alignment = 'r' | 's';

export interface DmarcRecordFields {
  p: Policy;
  // Empty: subdomains follow p, and the tag is left out.
  sp: Policy | '';
  adkim: Alignment;
  aspf: Alignment;
  pct: number;
  // Report URIs, such as mailto:dmarc@example.com.
  rua: string[];
  // Every other tag, in the order the record had them.
  extra: Array<[string, string]>;
}

const POLICIES: Policy[] = ['none', 'quarantine', 'reject'];

function policy(value: string | undefined): Policy | undefined {
  const lower = value?.trim().toLowerCase();
  return POLICIES.find((candidate) => candidate === lower);
}

function alignment(value: string | undefined): Alignment {
  return value?.trim().toLowerCase() === 's' ? 's' : 'r';
}

export function mailtoUri(address: string): string {
  return `mailto:${address}`;
}

// The address of a mailto: URI, without a size limit such as "!10m".
function mailtoAddress(uri: string): string | null {
  const match = /^mailto:([^!]+)/i.exec(uri.trim());
  return match ? match[1].trim().toLowerCase() : null;
}

export function hasReportAddress(rua: string[], address: string): boolean {
  return rua.some((uri) => mailtoAddress(uri) === address.trim().toLowerCase());
}

/**
 * The tags of a record, with reportAddress added to rua when the record
 * does not send reports there yet. Without a record, a new domain starts at
 * p=none: it only asks for reports.
 */
export function fieldsFromRecord(record: string | null, reportAddress: string | null): DmarcRecordFields {
  const fields: DmarcRecordFields = { p: 'none', sp: '', adkim: 'r', aspf: 'r', pct: 100, rua: [], extra: [] };

  for (const part of (record ?? '').split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0) continue;
    const tag = part.slice(0, separator).trim().toLowerCase();
    const value = part.slice(separator + 1).trim();
    switch (tag) {
      case 'v':
        break;
      case 'p':
        fields.p = policy(value) ?? 'none';
        break;
      case 'sp':
        fields.sp = policy(value) ?? '';
        break;
      case 'adkim':
        fields.adkim = alignment(value);
        break;
      case 'aspf':
        fields.aspf = alignment(value);
        break;
      case 'pct': {
        const pct = Number.parseInt(value, 10);
        fields.pct = Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : 100;
        break;
      }
      case 'rua':
        fields.rua = value.split(',').map((uri) => uri.trim()).filter(Boolean);
        break;
      default:
        if (tag !== '') fields.extra.push([tag, value]);
    }
  }

  if (reportAddress && !hasReportAddress(fields.rua, reportAddress)) {
    fields.rua.push(mailtoUri(reportAddress));
  }

  return fields;
}

/**
 * The record, with v and p first as RFC 7489 asks, and the tags that only
 * repeat a default left out.
 */
export function composeDmarcRecord(fields: DmarcRecordFields): string {
  const tags: Array<[string, string]> = [['v', 'DMARC1'], ['p', fields.p]];
  if (fields.sp !== '') tags.push(['sp', fields.sp]);
  const rua = fields.rua.map((uri) => uri.trim()).filter(Boolean);
  if (rua.length > 0) tags.push(['rua', rua.join(',')]);
  if (fields.adkim === 's') tags.push(['adkim', 's']);
  if (fields.aspf === 's') tags.push(['aspf', 's']);
  if (fields.pct !== 100) tags.push(['pct', String(fields.pct)]);
  tags.push(...fields.extra);

  return tags.map(([tag, value]) => `${tag}=${value}`).join('; ');
}
