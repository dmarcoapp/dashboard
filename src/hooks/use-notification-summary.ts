import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { NOTIFICATION_SUMMARY_QUERY_KEY, notificationsService } from '@/services/notifications-service';

// Often enough that a sign-in alert shows up while the dashboard is open, and
// only while the tab is in front.
const REFRESH_MS = 60_000;

export function useNotificationSummary() {
  return useQuery({
    queryKey: NOTIFICATION_SUMMARY_QUERY_KEY,
    queryFn: () => notificationsService.summary(),
    refetchInterval: REFRESH_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });
}

export function useRefreshNotificationSummary(): () => Promise<void> {
  const queryClient = useQueryClient();
  return useCallback(() => queryClient.invalidateQueries({ queryKey: NOTIFICATION_SUMMARY_QUERY_KEY }), [queryClient]);
}
