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
  unusedEnvironment: string[];
  importedFromEnvironment: Record<string, string>;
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
  beginDate: ApiDateObject | null;
  endDate: ApiDateObject | null;
  domain: string | null;
  adkimPolicy: 'r' | 's' | null;
  aspfPolicy: 'r' | 's' | null;
  pPolicy: 'none' | 'quarantine' | 'reject' | 'unknown' | null;
  spPolicy: 'none' | 'quarantine' | 'reject' | 'unknown' | null;
  pctPolicy: number | null;
  npPolicy: 'none' | 'quarantine' | 'reject' | 'unknown' | null;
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
