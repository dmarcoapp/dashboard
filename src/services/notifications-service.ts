import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/lib/api-config';
import { appConfig, mockDelay } from '@/lib/app-config';
import {
  mockNotificationChannels,
  mockNotificationEvents,
  mockNotificationSettings,
  mockNotifications,
} from '@/lib/mock-data';
import type {
  ApiDateObject,
  ChannelTestResultApi,
  NotificationApi,
  NotificationChannelApi,
  NotificationChannelConfigApi,
  NotificationChannelInput,
  NotificationEvent,
  NotificationEventApi,
  Notifications,
  NotificationsApi,
  NotificationsResponse,
  NotificationSummaryApi,
} from '@/types/api';

export interface NotificationListParams {
  page?: number;
  pageSize?: number;
  unseen?: boolean;
  event?: NotificationEvent;
}

// The dashboard header and the notification center share it, so marking one
// seen on the page updates the badge too.
export const NOTIFICATION_SUMMARY_QUERY_KEY = ['notifications', 'summary'] as const;

let currentMockSettings: NotificationsApi = { ...mockNotificationSettings };
let currentMockNotifications: NotificationApi[] = mockNotifications.map((notification) => ({ ...notification }));
let currentMockChannels: NotificationChannelApi[] = mockNotificationChannels.map((channel) => ({ ...channel }));

const mockNow = (): ApiDateObject => ({
  date: new Date().toISOString().replace('T', ' ').replace('Z', '000'),
  timezone_type: 3,
  timezone: 'UTC',
});

// What the backend shows of a channel's settings, for mock mode.
const describeMockConfig = (
  type: NotificationChannelApi['type'],
  config: Record<string, string | null>,
  previous: NotificationChannelConfigApi = {},
): NotificationChannelConfigApi => {
  const value = (key: string): string | null | undefined => (key in config ? config[key] || null : undefined);
  switch (type) {
    case 'email':
      return { address: value('address') ?? previous.address ?? null };
    case 'ntfy':
      return {
        serverUrl: (value('serverUrl') ?? previous.serverUrl ?? 'https://ntfy.sh').replace(/\/+$/, ''),
        topic: value('topic') ?? previous.topic ?? null,
        username: value('username') ?? previous.username ?? null,
        hasToken: 'token' in config ? Boolean(config.token) : Boolean(previous.hasToken),
        hasPassword: 'password' in config ? Boolean(config.password) : Boolean(previous.hasPassword),
      };
    case 'discord': {
      const url = value('webhookUrl');
      return { webhookUrl: url ? url.replace(/(\/webhooks\/\d+\/).+$/, '$1••••') : previous.webhookUrl ?? null };
    }
    case 'webhook': {
      const url = value('url');
      return {
        url: url ? `${new URL(url).origin}/••••` : previous.url ?? null,
        hasSecret: 'secret' in config ? Boolean(config.secret) : Boolean(previous.hasSecret),
      };
    }
  }
};

const ROUTABLE: NotificationEvent[] = ['weekly_overview', 'mailbox_failing', 'mailbox_recovered', 'domain_inactive'];

export const notificationsService = {
  // The sign-in alert switch, and the weekly switch of dashboards before 0.10.
  async getSettings(): Promise<NotificationsApi> {
    if (appConfig.mockMode) {
      return currentMockSettings;
    }
    return apiClient.get<NotificationsApi>(API_ENDPOINTS.notifications);
  },

  async updateSettings(data: Notifications): Promise<NotificationsApi> {
    if (appConfig.mockMode) {
      if (typeof data.unusualNewLoginNotificationEnabled === 'boolean') {
        currentMockSettings = { ...currentMockSettings, unusualNewLoginNotificationEnabled: data.unusualNewLoginNotificationEnabled };
      }
      return currentMockSettings;
    }
    return apiClient.patch<NotificationsApi>(API_ENDPOINTS.notifications, data);
  },

  async list(params: NotificationListParams = {}): Promise<NotificationsResponse> {
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 25;

    if (appConfig.mockMode) {
      await mockDelay();
      const matching = currentMockNotifications.filter(
        (notification) => (!params.unseen || !notification.seenAt) && (!params.event || notification.event === params.event),
      );
      return {
        items: matching.slice((page - 1) * pageSize, page * pageSize),
        meta: {
          pageCount: Math.max(1, Math.ceil(matching.length / pageSize)),
          totalCount: matching.length,
          filterableFields: ['event', 'severity', 'createdAt'],
          sortableFields: ['createdAt'],
        },
      };
    }

    const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (params.unseen) query.set('unseen', '1');
    if (params.event) query.set('filter[eq:event]', params.event);
    return apiClient.get<NotificationsResponse>(`${API_ENDPOINTS.notificationList}?${query.toString()}`);
  },

  async summary(): Promise<NotificationSummaryApi> {
    if (appConfig.mockMode) {
      return {
        unseen: currentMockNotifications.filter((notification) => !notification.seenAt).length,
        unacknowledged: currentMockNotifications.filter((notification) => notification.needsAcknowledgment).reverse(),
      };
    }
    return apiClient.get<NotificationSummaryApi>(API_ENDPOINTS.notificationSummary);
  },

  async markSeen(id: string): Promise<NotificationApi> {
    if (appConfig.mockMode) {
      const now = mockNow();
      currentMockNotifications = currentMockNotifications.map((notification) =>
        notification.id === id ? { ...notification, seenAt: notification.seenAt ?? now } : notification,
      );
      const updated = currentMockNotifications.find((notification) => notification.id === id);
      if (!updated) throw new Error('No such notification.');
      return updated;
    }
    return apiClient.post<NotificationApi>(API_ENDPOINTS.notificationSeen(id));
  },

  // Marks every notification up to and including this one seen, so one that
  // arrived after the list was loaded stays unseen.
  async markSeenUpTo(id: string): Promise<{ marked: number }> {
    if (appConfig.mockMode) {
      const last = currentMockNotifications.find((notification) => notification.id === id);
      if (!last) return { marked: 0 };
      const now = mockNow();
      let marked = 0;
      currentMockNotifications = currentMockNotifications.map((notification) => {
        if (notification.seenAt || notification.createdAt.date > last.createdAt.date) return notification;
        marked += 1;
        return { ...notification, seenAt: now };
      });
      return { marked };
    }
    return apiClient.post<{ marked: number }>(API_ENDPOINTS.notificationsSeen, { upTo: id });
  },

  async acknowledge(id: string): Promise<NotificationApi> {
    if (appConfig.mockMode) {
      const now = mockNow();
      currentMockNotifications = currentMockNotifications.map((notification) =>
        notification.id === id
          ? { ...notification, seenAt: notification.seenAt ?? now, acknowledgedAt: now, needsAcknowledgment: false }
          : notification,
      );
      const updated = currentMockNotifications.find((notification) => notification.id === id);
      if (!updated) throw new Error('No such notification.');
      return updated;
    }
    return apiClient.post<NotificationApi>(API_ENDPOINTS.notificationAcknowledge(id));
  },

  async getEvents(): Promise<NotificationEventApi[]> {
    if (appConfig.mockMode) {
      return mockNotificationEvents;
    }
    return apiClient.get<NotificationEventApi[]>(API_ENDPOINTS.notificationEvents);
  },

  async getChannels(): Promise<NotificationChannelApi[]> {
    if (appConfig.mockMode) {
      await mockDelay();
      return currentMockChannels.map((channel) => ({ ...channel }));
    }
    return apiClient.get<NotificationChannelApi[]>(API_ENDPOINTS.notificationChannels);
  },

  async createChannel(input: NotificationChannelInput): Promise<NotificationChannelApi> {
    if (appConfig.mockMode) {
      const type = input.type ?? 'webhook';
      const channel: NotificationChannelApi = {
        id: crypto.randomUUID(),
        type,
        name: input.name?.trim() ?? '',
        enabled: input.enabled ?? true,
        events: (input.events ?? ['domain_inactive', 'mailbox_failing', 'mailbox_recovered']).filter((event) => ROUTABLE.includes(event)),
        config: describeMockConfig(type, input.config ?? {}),
        configUnreadable: false,
        lastSentAt: null,
        lastError: null,
        lastErrorAt: null,
        createdAt: mockNow(),
      };
      currentMockChannels = [...currentMockChannels, channel];
      return channel;
    }
    return apiClient.post<NotificationChannelApi>(API_ENDPOINTS.notificationChannels, input);
  },

  async updateChannel(id: string, input: NotificationChannelInput): Promise<NotificationChannelApi> {
    if (appConfig.mockMode) {
      const current = currentMockChannels.find((channel) => channel.id === id);
      if (!current) throw new Error('No such channel.');
      const updated: NotificationChannelApi = {
        ...current,
        name: input.name?.trim() ?? current.name,
        enabled: input.enabled ?? current.enabled,
        events: input.events ? input.events.filter((event) => ROUTABLE.includes(event)).sort() : current.events,
        config: input.config ? describeMockConfig(current.type, input.config, current.config) : current.config,
      };
      currentMockChannels = currentMockChannels.map((channel) => (channel.id === id ? updated : channel));
      return updated;
    }
    return apiClient.patch<NotificationChannelApi>(API_ENDPOINTS.notificationChannelById(id), input);
  },

  async deleteChannel(id: string): Promise<void> {
    if (appConfig.mockMode) {
      currentMockChannels = currentMockChannels.filter((channel) => channel.id !== id);
      return;
    }
    await apiClient.delete<void>(API_ENDPOINTS.notificationChannelById(id));
  },

  async testChannel(id: string): Promise<ChannelTestResultApi> {
    if (appConfig.mockMode) {
      await mockDelay();
      return { ok: true, error: null };
    }
    return apiClient.post<ChannelTestResultApi>(API_ENDPOINTS.notificationChannelTest(id));
  },
};
