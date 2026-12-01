import { useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BlocklistTable } from '@/components/blocklist/BlocklistTable';
import { BLOCKLIST_KIND_TEXT } from '@/components/blocklist/blocklist-kinds';
import type { BlocklistEntryKind } from '@/types/blocklist';

// The URL says "domains"; senders are the default and have no parameter.
const TAB_PARAM: Record<BlocklistEntryKind, string | null> = { sender: null, domain: 'domains' };

export default function BlocklistPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const kind: BlocklistEntryKind = searchParams.get('tab') === TAB_PARAM.domain ? 'domain' : 'sender';

  // Paging, sorting and search belong to one list, so a new tab starts clean.
  const handleTabChange = (value: string) => {
    const tab = TAB_PARAM[value as BlocklistEntryKind];
    setSearchParams(tab ? { tab } : {}, { replace: true });
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">Blocklist</h1>
        <p className="text-sm md:text-base text-muted-foreground">
          Reports that DMARCo drops instead of storing
        </p>
      </div>

      <Tabs value={kind} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="sender">{BLOCKLIST_KIND_TEXT.sender.tab}</TabsTrigger>
          <TabsTrigger value="domain">{BLOCKLIST_KIND_TEXT.domain.tab}</TabsTrigger>
        </TabsList>
        <TabsContent value="sender">
          {kind === 'sender' && <BlocklistTable key="sender" kind="sender" />}
        </TabsContent>
        <TabsContent value="domain">
          {kind === 'domain' && <BlocklistTable key="domain" kind="domain" />}
        </TabsContent>
      </Tabs>
    </div>
  );
}
