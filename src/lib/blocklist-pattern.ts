import type { BlocklistEntryKind } from '@/types/blocklist';

export interface BlocklistPatternValidation {
  valid: boolean;
  error?: string;
}

const AT_SYMBOL = '@';

const escapeRegex = (value: string) => value.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

// Labels of letters, digits, hyphens and * wildcards, at least two of them.
const DOMAIN_PATTERN = /^(?=.{1,253}$)(?:[a-z0-9*](?:[a-z0-9*-]{0,61}[a-z0-9*])?\.)+(?:\*|[a-z0-9*][a-z0-9*-]{0,61}[a-z0-9*])$/i;

// Only a sender pattern has an @. Used for entries from backends that do
// not send the kind yet.
export const blocklistPatternKind = (pattern: string): BlocklistEntryKind =>
  pattern.includes(AT_SYMBOL) ? 'sender' : 'domain';

export const normalizeBlocklistPattern = (pattern: string) => pattern.trim().toLowerCase();

// Each list takes only its own kind of pattern, and says where the other
// kind belongs, so a sender pattern never lands among the domains.
export const validateBlocklistPattern = (pattern: string, kind: BlocklistEntryKind): BlocklistPatternValidation => {
  const trimmed = pattern.trim();
  if (!trimmed) {
    return { valid: false, error: kind === 'domain' ? 'Please enter a domain.' : 'Please enter a sender address or pattern.' };
  }

  if (/\s/.test(trimmed)) {
    return { valid: false, error: 'Pattern cannot contain spaces.' };
  }

  if (kind === 'domain') {
    if (trimmed.includes(AT_SYMBOL)) {
      return { valid: false, error: 'A domain has no @. To block the address a report comes from, use the Senders tab.' };
    }
    if (!DOMAIN_PATTERN.test(trimmed)) {
      return { valid: false, error: 'Enter a domain such as example.com or *.example.com.' };
    }
    if (/^[*.]+$/.test(trimmed)) {
      return { valid: false, error: 'Pattern must not match every domain.' };
    }
    return { valid: true };
  }

  if (!trimmed.includes(AT_SYMBOL)) {
    return { valid: false, error: 'A sender needs an @, for example *@reporter.example. To block reports about a domain, use the Domains tab.' };
  }

  const atCount = (trimmed.match(/@/g) || []).length;
  if (atCount !== 1) {
    return { valid: false, error: 'Pattern must contain exactly one @.' };
  }

  const [localPart, domainPart] = trimmed.split(AT_SYMBOL);
  if (!localPart || !domainPart) {
    return { valid: false, error: 'Pattern must include both local part and domain.' };
  }

  return { valid: true };
};

export const blocklistPatternToRegex = (pattern: string) => {
  const normalized = normalizeBlocklistPattern(pattern);
  const escaped = escapeRegex(normalized);
  const regexSource = `^${escaped.replace(/\*/g, '.*')}$`;
  return new RegExp(regexSource, 'i');
};

export const matchesBlocklistPattern = (pattern: string, email: string) => {
  const validation = validateBlocklistPattern(pattern, 'sender');
  if (!validation.valid) return false;
  if (!email.includes(AT_SYMBOL)) return false;

  const regex = blocklistPatternToRegex(pattern);
  return regex.test(email.toLowerCase());
};
