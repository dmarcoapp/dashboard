import { CheckCircle2 } from 'lucide-react';
import type { SourceIpInfo } from '@/types/api';

/**
 * The tooltip lines for a source's reverse DNS name and sending service.
 */
export function SourceHostnameLines({ info }: { info: SourceIpInfo | null | undefined }) {
  if (!info?.hostname) {
    return null;
  }

  return (
    <>
      {info.hostnameVerified && info.service && (
        <p><span className="text-muted-foreground">Service:</span> {info.service}</p>
      )}
      <p className="flex items-start gap-1">
        <span className="text-muted-foreground shrink-0">Hostname:</span>
        <span className="break-all">{info.hostname}</span>
        {info.hostnameVerified && (
          <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" aria-label="Verified" />
        )}
      </p>
      <p className="text-muted-foreground">
        {info.hostnameVerified
          ? 'Verified: the name resolves back to this address.'
          : 'Not verified: the name was not found to resolve back to this address, and its owner can set it to any name.'}
      </p>
    </>
  );
}
