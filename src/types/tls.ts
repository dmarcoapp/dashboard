import type { ApiDateObject, PaginationMetaApi, ReportSource } from '@/types/api';

// Why sessions to a mail server failed, as an SMTP TLS report (RFC 8460)
// describes it. Fields the reporter left out or sent empty are null.
export interface TlsFailureDetailApi {
  resultType: string | null;
  sendingMtaIp: string | null;
  receivingMxHostname: string | null;
  receivingMxHelo: string | null;
  receivingIp: string | null;
  failedSessionCount: number;
  additionalInformation: string | null;
  failureReasonCode: string | null;
}

// One policy of a TLS report: the MTA-STS (sts) or DANE (tlsa) policy the
// sender applied to a domain, or no-policy-found.
export interface TlsReportPolicyApi {
  policyType: string;
  policyDomain: string;
  policyStrings: string[];
  mxHosts: string[];
  successfulSessions: number;
  failedSessions: number;
  failureDetails: TlsFailureDetailApi[];
}

export interface TlsReportApi {
  id: string;
  organizationName: string;
  reportId: string;
  contactInfo: string | null;
  beginDate: ApiDateObject | string;
  endDate: ApiDateObject | string;
  successfulSessions: number;
  failedSessions: number;
  receivedAt: ApiDateObject | string;
  source: ReportSource;
  fromAddress: string;
  policyDomains: string[];
  // Only in the single report, not in the list.
  policies: TlsReportPolicyApi[] | null;
}

export interface TlsReportsResponse {
  items: TlsReportApi[];
  meta: PaginationMetaApi;
}
