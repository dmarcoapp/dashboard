import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DateTimeDisplay } from '@/components/ui/datetime-display';
import { useNotificationSummary, useRefreshNotificationSummary } from '@/hooks/use-notification-summary';
import { useToast } from '@/hooks/use-toast';
import { describeError } from '@/lib/api-errors';
import { notificationsService } from '@/services/notifications-service';
import type { NotificationApi } from '@/types/api';

const HIDDEN_KEY = 'dmarco.hiddenSecurityNotifications';

function readHidden(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Keeps account security notifications in front of the operator until they
 * say whether it was them, so a sign-in from a new address is seen at the
 * next visit even without outgoing email.
 *
 * Only a sign-in older than the one that raised a notification can confirm
 * it, so a stolen password cannot clear its own trace. A newer one can only
 * hide it in this browser; every other one still shows it.
 */
export function SecurityNotificationBanner() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: summary } = useNotificationSummary();
  const refreshSummary = useRefreshNotificationSummary();
  const [busy, setBusy] = useState<string | null>(null);
  const [hidden, setHidden] = useState<string[]>(readHidden);

  const pending = (summary?.unacknowledged ?? []).filter(
    (notification) => notification.confirmableHere || !hidden.includes(notification.id),
  );
  if (pending.length === 0) return null;

  const confirm = async (notification: NotificationApi, wasMe: boolean) => {
    setBusy(notification.id);
    try {
      await notificationsService.acknowledge(notification.id);
      await refreshSummary();
      if (!wasMe) navigate('/profile');
    } catch (error) {
      toast({ variant: 'destructive', title: 'Not confirmed', description: describeError(error) });
    } finally {
      setBusy(null);
    }
  };

  const hide = (notification: NotificationApi) => {
    const next = [...hidden.filter((id) => (summary?.unacknowledged ?? []).some((item) => item.id === id)), notification.id];
    localStorage.setItem(HIDDEN_KEY, JSON.stringify(next));
    setHidden(next);
  };

  return (
    <div className="space-y-3 border-b border-border p-4 md:px-6">
      {pending.map((notification) => (
        <Alert key={notification.id} variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>{notification.title}</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>
              <DateTimeDisplay date={notification.createdAt} />
              {notification.facts.length > 0 && ' · '}
              {notification.facts.map((fact) => `${fact.label}: ${fact.value}`).join(' · ')}
            </p>
            <p>{notification.body}</p>
            {notification.confirmableHere ? (
              <>
                <p className="font-medium">Was this you?</p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => confirm(notification, true)}>
                    Yes, it was me
                  </Button>
                  <Button size="sm" variant="destructive" disabled={busy !== null} onClick={() => confirm(notification, false)}>
                    No, change my password
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="font-medium">
                  Only a device that was already signed in before this can confirm it. Until then, every other device shows it
                  too.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => hide(notification)}>
                    Hide on this device
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => navigate('/profile')}>
                    Change my password
                  </Button>
                </div>
              </>
            )}
          </AlertDescription>
        </Alert>
      ))}
    </div>
  );
}
