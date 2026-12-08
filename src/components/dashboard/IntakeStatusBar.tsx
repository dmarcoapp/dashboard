import { formatDistanceToNowStrict } from 'date-fns';
import { CheckCircle2, Inbox } from 'lucide-react';
import { DateTimeDisplay } from '@/components/ui/datetime-display';
import { TouchTooltip } from '@/components/ui/touch-tooltip';
import type { DashboardIntakeApi, ReportType } from '@/types/api';

const TYPE_LABELS: Record<ReportType, string> = {
  aggregate: 'Aggregate',
  tls: 'TLS',
  failure: 'Failure',
};

function LastReceived({ type, at }: { type: ReportType; at: string | null }) {
  if (!at) {
    return (
      <span>
        {TYPE_LABELS[type]}: <span className="text-muted-foreground">none yet</span>
      </span>
    );
  }

  const date = new Date(at);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return (
    <span>
      {TYPE_LABELS[type]}:{' '}
      <TouchTooltip content={<DateTimeDisplay date={date} showTimezone />} side="bottom">
        <span className="cursor-help text-foreground">{formatDistanceToNowStrict(date, { addSuffix: true })}</span>
      </TouchTooltip>
    </span>
  );
}

/**
 * Whether reports are coming in: one line on when each type of report last
 * arrived.
 */
export function IntakeStatusBar({ intake }: { intake: DashboardIntakeApi | null }) {
  if (!intake) {
    return null;
  }

  // A mailbox that cannot be read is told in a notification, not here.
  const failing = intake.mailboxes.filter((mailbox) => mailbox.failing);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Inbox className="h-4 w-4" />
          Last report received
        </span>
        <LastReceived type="aggregate" at={intake.lastReceived.aggregate} />
        <LastReceived type="tls" at={intake.lastReceived.tls} />
        <LastReceived type="failure" at={intake.lastReceived.failure} />
        {intake.mailboxes.length > 0 && failing.length === 0 && (
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-success" />
            {intake.mailboxes.length === 1 ? 'The mailbox is read without errors' : `All ${intake.mailboxes.length} mailboxes are read without errors`}
          </span>
        )}
      </div>
    </div>
  );
}
