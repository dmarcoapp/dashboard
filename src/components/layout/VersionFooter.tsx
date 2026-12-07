import { ArrowUpCircle, Github } from 'lucide-react';
import { useVersion } from '@/hooks/use-version';
import { GITHUB_URL, UPGRADE_URL } from '@/lib/app-version';
import { cn } from '@/lib/utils';

interface VersionFooterProps {
  className?: string;
}

// The running version, a way to the upgrade steps when a newer release is
// out, and the project on GitHub.
export function VersionFooter({ className }: VersionFooterProps) {
  const { version, dashboard, backend, update } = useVersion();
  const details = [
    `Dashboard ${dashboard ?? 'dev'}`,
    `Backend ${backend ?? 'dev'}`,
  ].join(' · ');

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground tabular-nums" title={details}>
          DMARCo {version ? `v${version}` : 'dev'}
        </span>
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          aria-label="DMARCo on GitHub"
          title="DMARCo on GitHub"
        >
          <Github className="h-4 w-4" />
          <span>GitHub</span>
        </a>
      </div>
      {update && (
        <a
          href={UPGRADE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 rounded-md border border-primary/30 bg-primary/10 px-2 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/15"
          title={`v${update} is out. How to upgrade`}
        >
          <ArrowUpCircle className="h-4 w-4 shrink-0" />
          <span>Update available</span>
        </a>
      )}
    </div>
  );
}
