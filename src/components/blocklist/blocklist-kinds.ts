import type { BlocklistEntryKind } from '@/types/blocklist';

// Everything the Blocklist page says about one list, so the two tabs speak
// the same way and never mix their wording.
export interface BlocklistKindText {
  tab: string;
  title: string;
  description: string;
  column: string;
  empty: string;
  addButton: string;
  addTitle: string;
  addDescription: string;
  fieldLabel: string;
  placeholder: string;
  hint: string;
  removeTitle: string;
  removeDescription: string;
  bulkNoun: [string, string];
}

export const BLOCKLIST_KIND_TEXT: Record<BlocklistEntryKind, BlocklistKindText> = {
  sender: {
    tab: 'Senders',
    title: 'Blocked senders',
    description:
      'Report emails from these addresses are dropped as they arrive. Use it to stop a reporting service, such as *@reporter.example.',
    column: 'Sender',
    empty: 'No blocked senders',
    addButton: 'Block a sender',
    addTitle: 'Block a sender',
    addDescription:
      'Report emails from a matching address are dropped as they arrive. Reports already in DMARCo stay.',
    fieldLabel: 'Sender address or pattern',
    placeholder: '*@reporter.example',
    hint:
      'The address the report email comes from, not your domain. Use * as a wildcard, for example *@reporter.example for every address there.',
    removeTitle: 'Unblock this sender?',
    removeDescription: 'Report emails from this sender will be accepted again.',
    bulkNoun: ['sender', 'senders'],
  },
  domain: {
    tab: 'Domains',
    title: 'Blocked domains',
    description:
      'Reports about these domains are dropped, whoever sends them.',
    column: 'Domain',
    empty: 'No blocked domains',
    addButton: 'Block a domain',
    addTitle: 'Block a domain',
    addDescription: 'Reports about a matching domain are dropped, whoever sends them. Reports already in DMARCo stay.',
    fieldLabel: 'Domain',
    placeholder: 'example.com',
    hint:
      'example.com blocks only example.com. To block its subdomains, add *.example.com as well.',
    removeTitle: 'Unblock this domain?',
    removeDescription: 'Reports about this domain will be accepted again.',
    bulkNoun: ['domain', 'domains'],
  },
};
