import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck, ChevronLeft, ChevronRight, Loader2, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { LoadError } from '@/components/LoadError';
import { NotificationItem } from '@/components/notifications/NotificationItem';
import { useNotificationSummary, useRefreshNotificationSummary } from '@/hooks/use-notification-summary';
import { useToast } from '@/hooks/use-toast';
import { describeError } from '@/lib/api-errors';
import { notificationsService } from '@/services/notifications-service';
import type { NotificationApi, NotificationEvent, NotificationEventApi, NotificationsResponse } from '@/types/api';

const PAGE_SIZE = 25;
const ALL = 'all';

/**
 * Every notification DMARCo kept, whether or not a channel sent it on.
 */
export default function NotificationsPage() {
  const { toast } = useToast();
  const { data: summary } = useNotificationSummary();
  const refreshSummary = useRefreshNotificationSummary();
  const [page, setPage] = useState(1);
  const [unseenOnly, setUnseenOnly] = useState(false);
  const [event, setEvent] = useState<NotificationEvent | typeof ALL>(ALL);
  const [events, setEvents] = useState<NotificationEventApi[]>([]);
  const [response, setResponse] = useState<NotificationsResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isMarking, setIsMarking] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setResponse(
        await notificationsService.list({
          page,
          pageSize: PAGE_SIZE,
          unseen: unseenOnly,
          event: event === ALL ? undefined : event,
        }),
      );
    } catch (error) {
      setLoadError(describeError(error));
    }
  }, [event, page, unseenOnly]);

  useEffect(() => {
    load();
  }, [load]);

  // The banner above the page can confirm a sign-in, so the list follows the
  // summary's count of those still waiting.
  const waiting = summary?.unacknowledged.length;
  const previousWaiting = useRef(waiting);
  useEffect(() => {
    if (previousWaiting.current !== undefined && waiting !== undefined && waiting < previousWaiting.current) load();
    previousWaiting.current = waiting;
  }, [load, waiting]);

  useEffect(() => {
    notificationsService.getEvents().then(setEvents).catch(() => setEvents([]));
  }, []);

  const replace = (updated: NotificationApi) => {
    setResponse((current) =>
      current
        ? { ...current, items: current.items.map((notification) => (notification.id === updated.id ? updated : notification)) }
        : current,
    );
  };

  const handleOpen = async (notification: NotificationApi) => {
    try {
      replace(await notificationsService.markSeen(notification.id));
      refreshSummary();
    } catch {
      // Opening still works; it is marked seen next time.
    }
  };

  // Up to the newest one there is now, so a notification arriving while
  // this runs stays unseen.
  const handleMarkAllSeen = async () => {
    setIsMarking(true);
    try {
      const newest = (await notificationsService.list({ pageSize: 5 })).items[0];
      if (newest) await notificationsService.markSeenUpTo(newest.id);
      await Promise.all([load(), refreshSummary()]);
    } catch (error) {
      toast({ variant: 'destructive', title: 'Not marked as seen', description: describeError(error) });
    } finally {
      setIsMarking(false);
    }
  };

  const pageCount = response?.meta.pageCount ?? 1;
  const unseen = summary?.unseen ?? 0;

  return (
    <div className="max-w-4xl space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Notifications</h1>
          <p className="text-muted-foreground">Everything DMARCo told you about, kept for a year</p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/platform?tab=notifications">
            <Settings className="mr-2 h-4 w-4" />
            Channels
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={unseenOnly ? 'unseen' : ALL}
          onValueChange={(value) => {
            setUnseenOnly(value === 'unseen');
            setPage(1);
          }}
        >
          <SelectTrigger className="w-36" aria-label="Show">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All</SelectItem>
            <SelectItem value="unseen">Unseen</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={event}
          onValueChange={(value) => {
            setEvent(value as NotificationEvent | typeof ALL);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-60" aria-label="Kind">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Every kind</SelectItem>
            {events.map((item) => (
              <SelectItem key={item.event} value={item.event}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="ghost" size="sm" className="ml-auto" onClick={handleMarkAllSeen} disabled={isMarking || unseen === 0}>
          {isMarking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCheck className="mr-2 h-4 w-4" />}
          Mark all as seen
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {loadError ? (
            <div className="p-4">
              <LoadError message={loadError} onRetry={load} />
            </div>
          ) : response === null ? (
            <div className="space-y-2 p-4">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : response.items.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              {unseenOnly || event !== ALL ? 'Nothing matches.' : 'No notifications yet.'}
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {response.items.map((notification) => (
                <NotificationItem key={notification.id} notification={notification} onOpen={handleOpen} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {pageCount > 1 && (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage((current) => current - 1)} disabled={page <= 1}>
            <ChevronLeft className="mr-1 h-4 w-4" />
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {pageCount}
          </span>
          <Button variant="outline" size="sm" onClick={() => setPage((current) => current + 1)} disabled={page >= pageCount}>
            Next
            <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
