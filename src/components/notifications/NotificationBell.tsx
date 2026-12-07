import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DateTimeDisplay } from '@/components/ui/datetime-display';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { SeverityIcon } from '@/components/notifications/NotificationItem';
import { useNotificationSummary, useRefreshNotificationSummary } from '@/hooks/use-notification-summary';
import { describeError } from '@/lib/api-errors';
import { cn } from '@/lib/utils';
import { notificationsService } from '@/services/notifications-service';
import type { NotificationApi } from '@/types/api';

const LATEST = 10;

/**
 * The bell in the header: how many notifications are unseen, and the latest
 * ones a click away.
 */
export function NotificationBell() {
  const navigate = useNavigate();
  const { data: summary } = useNotificationSummary();
  const refreshSummary = useRefreshNotificationSummary();
  const [open, setOpen] = useState(false);
  const [latest, setLatest] = useState<NotificationApi[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const unseen = summary?.unseen ?? 0;

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) return;
    setError(null);
    notificationsService
      .list({ pageSize: LATEST })
      .then((response) => setLatest(response.items))
      .catch((loadError) => setError(describeError(loadError)));
  };

  const openNotification = async (notification: NotificationApi) => {
    setOpen(false);
    if (!notification.seenAt) {
      try {
        await notificationsService.markSeen(notification.id);
      } finally {
        refreshSummary();
      }
    }
    navigate(notification.linkPath ?? '/notifications');
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={unseen > 0 ? `Notifications, ${unseen} unseen` : 'Notifications'}>
          <Bell className="h-5 w-5" />
          {unseen > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-destructive-foreground">
              {unseen > 99 ? '99+' : unseen}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[22rem] max-w-[calc(100vw-2rem)] p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <span className="font-semibold">Notifications</span>
          {unseen > 0 && <span className="text-xs text-muted-foreground">{unseen} unseen</span>}
        </div>
        <div className="max-h-96 overflow-y-auto">
          {error ? (
            <p className="p-4 text-sm text-destructive">{error}</p>
          ) : latest === null ? (
            <div className="flex justify-center p-6">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : latest.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">Nothing yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {latest.map((notification) => (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => openNotification(notification)}
                    className={cn('flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-muted/60', !notification.seenAt && 'bg-primary/5')}
                  >
                    <SeverityIcon severity={notification.severity} className="mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className={cn('line-clamp-2 text-sm', !notification.seenAt && 'font-semibold')}>{notification.title}</p>
                      <p className="text-xs text-muted-foreground">
                        <DateTimeDisplay date={notification.createdAt} />
                      </p>
                    </div>
                    {!notification.seenAt && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unseen" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="border-t border-border p-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={() => {
              setOpen(false);
              navigate('/notifications');
            }}
          >
            View all
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
