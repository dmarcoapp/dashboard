// API Configuration
// The base URL comes from the runtime configuration, with the build-time
// VITE_API_BASE_URL as a fallback for local development. Without either, /api
// on this origin is the right guess, because that is where the Compose stack
// serves the API, behind the same web server as the dashboard.
import { apiBaseUrl } from './runtime-config';

export const API_BASE_URL = apiBaseUrl || '/api';

export const API_ENDPOINTS = {
  // Auth
  login: '/v1/auth/login_check',
  authStatus: '/v1/auth/status',
  logout: '/v1/user/logout',
  refreshToken: '/v1/auth/token_refresh',
  
  // User/Profile
  profile: '/v1/user/profile',
  profileTwoFactor: '/v1/user/profile/2fa',
  enableTwoFactorApp: '/v1/user/profile/2fa/app/enable',
  disableTwoFactorApp: '/v1/user/profile/2fa/app/disable',
  notifications: '/v1/user/notifications',

  // Notification center
  notificationList: '/v1/notifications',
  notificationSummary: '/v1/notifications/summary',
  notificationsSeen: '/v1/notifications/seen',
  notificationSeen: (id: string) => `/v1/notifications/${id}/seen`,
  notificationAcknowledge: (id: string) => `/v1/notifications/${id}/acknowledge`,
  notificationEvents: '/v1/platform/notifications/events',
  notificationChannels: '/v1/platform/notifications/channels',
  notificationChannelById: (id: string) => `/v1/platform/notifications/channels/${id}`,
  notificationChannelTest: (id: string) => `/v1/platform/notifications/channels/${id}/test`,

  // Platform
  platformSettings: '/v1/platform/settings',
  platformTestEmail: '/v1/platform/mailer/test',
  platformVersion: '/v1/platform/version',
  mailboxes: '/v1/platform/intake/mailboxes',
  mailboxById: (id: string) => `/v1/platform/intake/mailboxes/${id}`,
  mailboxTest: (id: string) => `/v1/platform/intake/mailboxes/${id}/test`,
  mailboxPoll: (id: string) => `/v1/platform/intake/mailboxes/${id}/poll`,
  mailboxLog: (id: string) => `/v1/platform/intake/mailboxes/${id}/log`,
  intakeKeys: '/v1/platform/intake/keys',
  intakeKeyById: (id: string) => `/v1/platform/intake/keys/${id}`,
  intakeWebhookSecret: '/v1/platform/intake/webhook-secret',
  intakeAddresses: '/v1/platform/intake/addresses',
  metricsToken: '/v1/platform/metrics-token',
  // Scraped by Prometheus, not called by the dashboard.
  metrics: '/v1/metrics',
  mcpTokens: '/v1/platform/mcp/tokens',
  mcpTokenById: (id: string) => `/v1/platform/mcp/tokens/${id}`,
  mcp: '/v1/mcp',
  mcpConnections: '/v1/platform/mcp/connections',
  mcpConnectionById: (id: string) => `/v1/platform/mcp/connections/${id}`,
  oauthAuthorization: '/v1/oauth/authorization',
  // Called by whatever sends reports in, not by the dashboard.
  intakeReports: '/v1/intake/reports',
  intakeWebhook: '/v1/intake/webhook',
  
  // Reports
  reports: '/v1/dmarc/reports',
  reportById: (id: string) => `/v1/dmarc/reports/${id}`,
  reportRecords: (reportId: string) => `/v1/dmarc/reports/${reportId}/records`,
  reportXml: (reportId: string) => `/v1/dmarc/reports/${reportId}/xml`,
  recordsExport: '/v1/dmarc/records/export',
  failureReports: '/v1/dmarc/failure-reports',
  failureReportsExport: '/v1/dmarc/failure-reports/export',
  failureReportById: (id: string) => `/v1/dmarc/failure-reports/${id}`,
  failureReportRaw: (id: string) => `/v1/dmarc/failure-reports/${id}/raw`,

  // SMTP TLS reports
  tlsReports: '/v1/tls/reports',
  tlsReportsExport: '/v1/tls/reports/export',
  tlsReportById: (id: string) => `/v1/tls/reports/${id}`,
  tlsReportJson: (id: string) => `/v1/tls/reports/${id}/json`,
  
  // Domains
  domains: '/v1/dmarc/domains',
  domainById: (id: string) => `/v1/dmarc/domains/${id}`,
  domainCheck: (id: string) => `/v1/dmarc/domains/${id}/check`,

  // Blocklist
  blocklist: '/v1/blocklist',
  blocklistById: (id: string) => `/v1/blocklist/${id}`,
  
  // Dashboard
  dashboard: '/v1/dashboard',
} as const;
