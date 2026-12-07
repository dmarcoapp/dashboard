import type { NotificationChannelType } from '@/types/api';

export const CHANNEL_TYPE_LABELS: Record<NotificationChannelType, string> = {
  email: 'Email',
  ntfy: 'ntfy',
  discord: 'Discord',
  webhook: 'Webhook',
};
