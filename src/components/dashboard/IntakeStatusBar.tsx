import { CheckCircle2 } from 'lucide-react';
import type { DashboardIntakeApi } from '@/types/api';

/**
 * One line saying every mailbox is read without errors.
 */
export function IntakeStatusBar({ intake }: { intake: DashboardIntakeApi | null }) {
  if (!intake) {
    return null;
  }

  // A mailbox that cannot be read is told in a notification, not here.
  const failing = intake.mailboxes.filter((mailbox) => mailbox.failing);
  if (intake.mailboxes.length === 0 || failing.length > 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <CheckCircle2 className="h-4 w-4 text-success" />
      {intake.mailboxes.length === 1 ? 'The mailbox is read without errors' : `All ${intake.mailboxes.length} mailboxes are read without errors`}
    </div>
  );
}
