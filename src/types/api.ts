// Auth Types
export interface LoginRequest {
  username: string;
  password: string;
  two_factor_code?: string;
}

export interface LoginResponse {
  token: string;
  refresh_token: string;
  refresh_token_expiration: string;
}

export interface AuthStatus {
  accountExists: boolean;
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

// User Types
export interface User {
  id: string;
  email: string | null;
  name: string | null;
  sharedAggregatePostboxAddress: string | null;
}

export interface TwoFactorProfile {
  twoFactorMethod: string | null;
  twoFactorAppEnabled: boolean | null;
  twoFactorAppSecret: string | null;
  twoFactorAppOtpAuthUri: string | null;
  twoFactorAppQrContent: string | null;
}

export interface PasswordChangeResponse extends User {
  token?: string;
  refresh_token?: string;
}

export interface UpdateProfileRequest {
  name?: string | null;
  password?: string | null;
  currentPassword?: string | null;
}

export interface Notifications {
  unusualNewLoginNotificationEnabled?: boolean | null;
  weeklyOverviewNotificationEnabled?: boolean | null;
}

export interface NotificationsApi {
  unusualNewLoginNotificationEnabled: boolean;
  weeklyOverviewNotificationEnabled: boolean;
}

// Platform Types
export type SmtpSecurity = 'tls' | 'starttls' | 'none';

export interface PlatformSettingsApi {
  // 'legacy' while the settings still come from the server's .env, until the
  // installer has generated APP_ENCRYPTION_KEY.
  mode: 'platform' | 'legacy';
  reportRetentionDays: number;
  ipLookupEnabled: boolean;
  // The IANA time zone dates and times are shown in. The API sends them in UTC.
  displayTimezone: string;
  mailConfigured: boolean;
  smtpHost: string | null;
  smtpPort: number | null;
  smtpSecurity: SmtpSecurity | null;
  smtpUsername: string | null;
  smtpPasswordSet: boolean;
  smtpPasswordUnreadable: boolean;
  senderAddress: string | null;
  effectiveSenderAddress: string;
  defaultSenderAddress: string;
  // The webhook's report address, made from the report address domain.
  reportAddress: string | null;
  reportAddressDomain: string | null;
  // The API switch, and one each for the upload endpoint and the webhook,
  // which take reports only while the API switch is on as well.
  apiIntakeEnabled: boolean;
  uploadEndpointEnabled: boolean;
  webhookEnabled: boolean;
  webhookSecretSet: boolean;
  // Whether AI assistants may read the reports through the MCP endpoint.
  mcpEnabled: boolean;
  // Whether the backend asks GitHub once a day for the latest release.
  updateCheckEnabled: boolean;
  // Whether Prometheus may scrape the metrics endpoint, and whether there is
  // a metrics token to do it with. Left out by backends before 0.12.
  metricsEnabled?: boolean;
  metricsTokenSet?: boolean;
  unusedEnvironment: string[];
  importedFromEnvironment: Record<string, string>;
}

// The backend's version, and the latest releases on GitHub while the update
// check is on. Versions have no leading "v"; "dev" is a build not made from a
// release.
export interface VersionApi {
  version: string;
  updateCheckEnabled: boolean;
  latestBackend: string | null;
  latestDashboard: string | null;
  checkedAt: string | null;
}

// A field left out stays as it is. An empty string clears it.
export interface PlatformSettingsUpdate {
  reportRetentionDays?: number;
  ipLookupEnabled?: boolean;
  displayTimezone?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpSecurity?: SmtpSecurity;
  smtpUsername?: string;
  smtpPassword?: string;
  senderAddress?: string;
  apiIntakeEnabled?: boolean;
  uploadEndpointEnabled?: boolean;
  webhookEnabled?: boolean;
  reportAddressDomain?: string;
  mcpEnabled?: boolean;
  updateCheckEnabled?: boolean;
  metricsEnabled?: boolean;
}

export interface TestEmailResultApi {
  sent: boolean;
  recipient: string;
  error: string | null;
}

// Report intake Types
export type MailboxSecurity = 'tls' | 'starttls';
export type MailboxAfterImport = 'mark_seen' | 'move' | 'delete' | 'leave';

export interface MailboxApi {
  id: string;
  name: string;
  host: string;
  port: number;
  security: MailboxSecurity;
  username: string;
  authMethod: 'password';
  // Stored with another APP_ENCRYPTION_KEY, so it has to be entered again.
  passwordUnreadable: boolean;
  folder: string;
  reportAddress: string | null;
  afterImport: MailboxAfterImport;
  moveToFolder: string | null;
  enabled: boolean;
  pollIntervalMinutes: number;
  firstImportDays: number;
  lastPolledAt: ApiDateObject | null;
  lastSuccessAt: ApiDateObject | null;
  lastError: string | null;
  consecutiveFailures: number;
  createdAt: ApiDateObject | null;
}

// A field left out stays as it is. The password is never sent back, and an
// empty one keeps the stored password.
export interface MailboxInput {
  name?: string;
  host?: string;
  port?: number;
  security?: MailboxSecurity;
  username?: string;
  password?: string;
  folder?: string;
  reportAddress?: string;
  afterImport?: MailboxAfterImport;
  moveToFolder?: string;
  enabled?: boolean;
  pollIntervalMinutes?: number;
  firstImportDays?: number;
}

export interface MailboxTestResultApi {
  ok: boolean;
  error: string | null;
  messages: number | null;
  folders: string[];
}

export interface MailboxLogEntryApi {
  level: 'info' | 'warning' | 'error';
  message: string;
  context: Record<string, string | number | boolean | null>;
  createdAt: ApiDateObject;
}

export interface ApiIntakeKeyApi {
  id: string;
  name: string;
  preview: string;
  createdAt: ApiDateObject;
  lastUsedAt: ApiDateObject | null;
  // Only in the answer that made the key.
  token: string | null;
}

// What an MCP token lets an assistant do: read, or also use the tools that
// change something (check a domain, read a mailbox now, edit the blocklist).
export type McpTokenScope = 'read' | 'read_write';

// A token an AI assistant signs in to the MCP endpoint with.
export interface McpAccessTokenApi {
  id: string;
  name: string;
  preview: string;
  scope: McpTokenScope;
  createdAt: ApiDateObject;
  lastUsedAt: ApiDateObject | null;
  // Only in the answer that made the token.
  token: string | null;
}

// An app the operator connected to the MCP endpoint with OAuth.
export interface McpConnectionApi {
  id: string;
  name: string;
  redirectHost: string;
  scope: McpTokenScope;
  createdAt: ApiDateObject;
  lastUsedAt: ApiDateObject | null;
}

// An app asking to connect, as the authorization page shows it.
export interface OAuthAuthorizationApi {
  // The name the app gave itself, which nothing checks.
  clientName: string;
  redirectHost: string;
  asksToWrite: boolean;
}

export interface OAuthRedirectApi {
  redirectTo: string;
}

export interface IntakeAddressApi {
  address: string;
  kind: 'webhook' | 'mailbox';
  label: string;
}

// Date object from API
export interface ApiDateObject {
  date: string;
  timezone_type: number;
  timezone: string;
}

// Report Types

// How a report reached DMARCo: from a mailbox over IMAP, through the upload
// endpoint, or posted to the webhook.
export type ReportSource = 'mailbox' | 'upload' | 'webhook';

export interface ReportApi {
  id: string;
  domainId: string | null;
  receivedAt?: ApiDateObject | string | null;
  source?: ReportSource | null;
  lastChecked: ApiDateObject | null;
  lastError: string | null;
  fromAddress: string | null;
  reportingOrganization: string | null;
  reportingOrganizationEmail: string | null;
  reportingOrganizationExtraContact: string | null;
  reportId: string | null;
  isVerified: boolean | null;
  // Read from XML that was not well-formed: records may be missing.
  recovered?: boolean;
  beginDate: ApiDateObject | null;
  endDate: ApiDateObject | null;
  domain: string | null;
  adkimPolicy: 'r' | 's' | null;
  aspfPolicy: 'r' | 's' | null;
  pPolicy: 'none' | 'quarantine' | 'reject' | 'unknown' | null;
  spPolicy: 'none' | 'quarantine' | 'reject' | 'unknown' | null;
  pctPolicy: number | null;
  npPolicy: 'none' | 'quarantine' | 'reject' | 'unknown' | null;
  // RFC 9990 fields, left out by backends from before they were kept.
  // "y" when the published policy was in test mode (t=y).
  testingPolicy?: string | null;
  // How the receiver found the policy: "psl" or "treewalk".
  discoveryMethod?: string | null;
  foPolicy?: string | null;
  // The software that wrote the report.
  generator?: string | null;
  // What the reporter says went wrong while it made the report.
  reportErrors?: string[];
  sumCount: number | null;
  dmarcCompliance: number | null;
  spfCompliance: number | null;
  dkimCompliance: number | null;
}

export interface SourceIpInfo {
  orgName: string | null;
  orgCountry: string | null;
  orgAbuseEmail: string | null;
  orgTechEmail: string | null;
  /** The source's name in reverse DNS. */
  hostname?: string | null;
  /** Whether the name resolves back to the source address. */
  hostnameVerified?: boolean;
  /** The sending service a verified name belongs to. */
  service?: string | null;
}

export interface ReportRecordApi {
  id: string;
  reportId: string | null;
  sourceIp: string | null;
  sourceIpInfo: SourceIpInfo | null;
  count: number | null;
  disposition: 'none' | 'quarantine' | 'reject' | 'unknown' | null;
  dkimAlign: 'fail' | 'pass' | 'unknown' | null;
  spfAlign: 'fail' | 'pass' | 'unknown' | null;
  dkimAuth: string | null;
  dkimDomain: string | null;
  dkimSelector: string | null;
  spfAuth: string | null;
  spfDomain: string | null;
  // Left out by backends from before these were kept.
  headerFrom?: string | null;
  envelopeFrom?: string | null;
  // The domain the messages were sent to.
  envelopeTo?: string | null;
  // The reporter's own words on DKIM and SPF results.
  humanResults?: AuthHumanResultApi[];
  overrideReasons?: PolicyOverrideReasonApi[];
}

export interface AuthHumanResultApi {
  method: 'dkim' | 'spf';
  domain: string;
  text: string;
}

export interface PolicyOverrideReasonApi {
  type: string;
  comment: string | null;
}

export interface PaginationMetaApi {
  pageCount: number;
  totalCount: number;
  filterableFields: string[];
  sortableFields: string[];
}

export interface ReportsResponse {
  items: ReportApi[];
  meta: PaginationMetaApi;
}

export interface RecordsResponse {
  items: ReportRecordApi[];
  meta: PaginationMetaApi;
}

export interface BulkDeleteReportsRequest {
  ids: string[];
}

export interface BulkDeleteReportsResponse {
  deletedCount: number;
}

// Dashboard/Stats Types
export interface ComplianceData {
  dmarc: number;
  dkim: number;
  spf: number;
}

export interface TopIpAggregate {
  sourceIp: string | null;
  count: number;
  sourceIpInfo: SourceIpInfo;
}

export interface TopReportingOrganizationAggregate {
  reportingOrganization: string | null;
  count: number;
}

export interface SourceCountryDistributionItem {
  country: string | null;
  count: number;
}

export interface DashboardApi {
  reportCount: number;
  reportTrend: number;
  messageCount: number;
  messageTrend: number;
  passRate: number; // 0-1 float
  passTrend: number;
  threatsBlockedCount: number;
  threatsBlockedTrend: number;
  messageCountByDate: Record<string, number>; // { "YYYY-MM-DD": count }
  threatCountByDate: Record<string, number>; // { "YYYY-MM-DD": count }
  compliance: ComplianceData;
  complianceTrend: ComplianceData;
  newDomainCount: number;
  newDomainTrend: number;
  newDomains: string[];
  topOffenders: TopIpAggregate[];
  topSenders: TopIpAggregate[];
  topReportingOrganizations: TopReportingOrganizationAggregate[];
  sourceCountryDistribution: SourceCountryDistributionItem[];
  // SMTP TLS reports, by the period they began in.
  tls: DashboardTlsApi;
  // DMARC failure reports, by when they arrived.
  failureReports: DashboardFailureReportsApi;
  // The days shown and the days compared with, both ends included, in UTC.
  period: DashboardPeriodApi | null;
  // Reports of each type: aggregate and TLS by the day they began, failure by
  // the day it arrived.
  reports: Record<ReportType, { count: number; trend: number }>;
  // Messages that failed DMARC and were delivered all the same.
  failedDeliveredCount: number;
  failedDeliveredTrend: number;
  failedDeliveredCountByDate: Record<string, number>;
  // Every domain that reported, the ones needing attention first.
  domains: DashboardDomainApi[];
  // Whether reports are coming in; null from a backend that does not say.
  intake: DashboardIntakeApi | null;
}

export type ReportType = 'aggregate' | 'tls' | 'failure';

export interface DashboardPeriodApi {
  start: string; // YYYY-MM-DD
  end: string;
  previousStart: string;
  previousEnd: string;
  // False when report retention deleted part of the days compared with.
  comparable: boolean;
}

export interface DashboardDomainApi {
  domain: string;
  domainId: string | null;
  policy: string | null;
  // The policy of the period before, when it differs.
  previousPolicy: string | null;
  isNew: boolean;
  needsAttention: boolean;
  messages: number;
  passRate: number | null;
  failedDelivered: number;
  blocked: number;
  previousMessages: number | null;
  passRateChangePoints: number | null;
}

export interface DashboardIntakeApi {
  reportAddress: string | null;
  // ISO dates, null for a type none has arrived of.
  lastReceived: Record<ReportType, string | null>;
  // The mailboxes that are switched on.
  mailboxes: { name: string; failing: boolean; consecutiveFailures: number; lastSuccessAt: string | null }[];
}

export interface DashboardTlsApi {
  successfulSessions: number;
  failedSessions: number;
  failedTrend: number;
  // The domains with the most failed sessions, then the most sessions.
  domains: { domain: string; successfulSessions: number; failedSessions: number }[];
  // Failed sessions by the result type reporters gave (RFC 8460), the most
  // first; null where they gave none.
  failureReasons: { resultType: string | null; sessions: number }[];
  policies: DashboardTlsPoliciesApi;
}

// The policy senders applied to each domain, each domain once under the
// strongest: tlsa (DANE), sts (MTA-STS) or no-policy-found.
export interface DashboardTlsPoliciesApi {
  types: { policyType: string; domains: number; sessions: number }[];
  // The domains no sender found a policy for, the most sessions first.
  withoutPolicy: { domain: string; sessions: number }[];
  withoutPolicyCount: number;
}

export interface DashboardFailureReportsApi {
  count: number;
  trend: number;
  // The domains with the most reports; null for reports that named none.
  domains: { domain: string | null; count: number }[];
  // Reports by what failed (dkim, spf...), the most first; null where the
  // report did not say.
  authFailures: { authFailure: string | null; count: number }[];
  // The source IPs with the most reports, and what aggregate reports of the
  // period know about them.
  sources: DashboardFailureSourceApi[];
}

export interface DashboardFailureSourceApi extends SourceIpInfo {
  ip: string;
  count: number;
  // How many domains its reports were about.
  domains: number;
}

// API Response wrapper
export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface ApiError {
  detail: string;
  status_code?: number;
}

// Notifications

export type NotificationEvent =
  | 'weekly_overview'
  | 'mailbox_failing'
  | 'mailbox_recovered'
  | 'domain_inactive'
  | 'login_unusual'
  | 'password_changed'
  | 'two_factor_enabled'
  | 'two_factor_disabled';

export type NotificationSeverity = 'info' | 'warning' | 'critical';

export type NotificationDeliveryStatus = 'pending' | 'sent' | 'failed';

export interface NotificationDeliveryApi {
  channelId: string;
  channel: string;
  type: NotificationChannelType;
  status: NotificationDeliveryStatus;
  // ISO 8601.
  at: string;
  error: string | null;
}

export interface NotificationApi {
  id: string;
  event: NotificationEvent;
  severity: NotificationSeverity;
  title: string;
  body: string;
  facts: { label: string; value: string }[];
  // A dashboard path, such as /domains/example.com.
  linkPath: string | null;
  // A longer plain-text version, such as the whole weekly overview.
  details: string | null;
  deliveries: NotificationDeliveryApi[];
  createdAt: ApiDateObject;
  seenAt: ApiDateObject | null;
}

export interface NotificationsResponse {
  items: NotificationApi[];
  meta: PaginationMetaApi;
}

export interface NotificationSummaryApi {
  unseen: number;
}

export interface NotificationEventApi {
  event: NotificationEvent;
  label: string;
  description: string;
  // Whether a channel can take it. Account security events go only to the
  // account's email address and the dashboard.
  routable: boolean;
}

export type NotificationChannelType = 'email' | 'ntfy' | 'discord' | 'webhook';

// Secrets are never sent back: only whether they are set. Webhook addresses
// come back shortened.
export interface NotificationChannelConfigApi {
  address?: string | null;
  serverUrl?: string;
  topic?: string | null;
  username?: string | null;
  hasToken?: boolean;
  hasPassword?: boolean;
  webhookUrl?: string | null;
  url?: string | null;
  hasSecret?: boolean;
}

export interface NotificationChannelApi {
  id: string;
  type: NotificationChannelType;
  name: string;
  enabled: boolean;
  events: NotificationEvent[];
  config: NotificationChannelConfigApi;
  configUnreadable: boolean;
  lastSentAt: ApiDateObject | null;
  lastError: string | null;
  lastErrorAt: ApiDateObject | null;
  createdAt: ApiDateObject | null;
}

// A field left out stays as it is. In config, null or an empty string removes
// a setting, and a setting left out keeps its stored value.
export interface NotificationChannelInput {
  type?: NotificationChannelType;
  name?: string;
  enabled?: boolean;
  events?: NotificationEvent[];
  config?: Record<string, string | null>;
}

export interface ChannelTestResultApi {
  ok: boolean;
  error: string | null;
}
