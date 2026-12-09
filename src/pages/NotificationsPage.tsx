import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck, Loader2, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { LoadError } from '@/components/LoadError';
import { ListPager } from '@/components/list/ListPager';
import { ListPagerSkeleton } from '@/components/skeletons';
import { NotificationItem } from '@/components/notifications/NotificationItem';
import { useNotificationSummary, useRefreshNotificationSummary } from '@/hooks/use-notification-summary';
import { useToast } from '@/hooks/use-toast';
import { useUrlFilters } from '@/hooks/use-url-filters';
import { describeError } from '@/lib/api-errors';
import { notificationsService } from '@/services/notifications-service';
import type { NotificationApi, NotificationEvent, NotificationEventApi, NotificationsResponse } from '@/types/api';

const ALL = 'all';

/**
 * Every notification DMARCo kept, whether or not a channel sent it on.
 */
export default function NotificationsPage() {
  const { toast } = useToast();
  const { data: summary } = useNotificationSummary();
  const refreshSummary = useRefreshNotificationSummary();
  // The page, its size and the filters live in the URL, as on every listing.
  const { pagination, setPage, setPageSize, setFilter, removeFieldFilters, getFilterValue } = useUrlFilters({ defaultPageSize: 25 });
  const { page, pageSize } = pagination;
  const unseenOnly = getFilterValue('unseen', 'eq') === 'true';
  const event = (getFilterValue('event', 'eq') ?? ALL) as NotificationEvent | typeof ALL;
  const [events, setEvents] = useState<NotificationEventApi[]>([]);
  const [response, setResponse] = useState<NotificationsResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isMarking, setIsMarking] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const result = await notificationsService.list({
        page,
        pageSize,
        unseen: unseenOnly,
        event: event === ALL ? undefined : event,
      });
      // A page past the last one, such as after marking all seen, shows the last.
      const lastPage = Math.max(1, result.meta.pageCount);
      if (page > lastPage) {
        setPage(lastPage);
        return;
      }
      setResponse(result);
    } catch (error) {
      setLoadError(describeError(error));
    }
  }, [event, page, pageSize, setPage, unseenOnly]);

  useEffect(() => {
    load();
  }, [load]);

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
          onValueChange={(value) =>
            value === 'unseen' ? setFilter({ field: 'unseen', operator: 'eq', value: 'true' }) : removeFieldFilters('unseen')
          }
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
          onValueChange={(value) =>
            value === ALL ? removeFieldFilters('event') : setFilter({ field: 'event', operator: 'eq', value })
          }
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
            <ul className="divide-y divide-border">
              {Array.from({ length: 4 }).map((_, i) => (
                <li key={i} className="flex items-start gap-3 p-4">
                  <Skeleton className="mt-0.5 h-4 w-4 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex h-6 items-center"><Skeleton className="h-4 w-72 max-w-full" /></div>
                    <div className="flex h-5 items-center"><Skeleton className="h-3.5 w-full max-w-xl" /></div>
                    <div className="flex h-4 items-center"><Skeleton className="h-3 w-32" /></div>
                  </div>
                  <Skeleton className="mt-1 h-4 w-4 shrink-0" />
                </li>
              ))}
            </ul>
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

      {response !== null && !loadError && (
        <ListPager
          className="mt-0"
          page={page}
          pageCount={pageCount}
          pageSize={pageSize}
          totalCount={response.meta.totalCount}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      )}
      {response === null && !loadError && <ListPagerSkeleton className="mt-0" />}
    </div>
  );
}
