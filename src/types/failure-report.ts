import type { ApiDateObject, PaginationMetaApi, ReportSource } from '@/types/api';

// A DMARC failure report (RFC 6591): one message that failed authentication,
// as a receiver described it.
export interface FailureReportApi {
  id: string;
  receivedAt: ApiDateObject | string;
  source: ReportSource;
  fromAddress: string;
  reportedDomain: string | null;
  // The domain's page, when DMARCo has aggregate reports for it.
  domainId: string | null;
  sourceIp: string | null;
  authFailure: string | null;
  deliveryResult: string | null;
  arrivalDate: ApiDateObject | string | null;
  originalMailFrom: string | null;
  originalRcptTo: string | null;
  originalFrom: string | null;
  originalSubject: string | null;
  userAgent: string | null;
  // Only in the single report: every field of the report, each with all its
  // values, and the headers of the message that failed.
  fields: Record<string, string[]> | null;
  originalHeaders: string | null;
}

export interface FailureReportsResponse {
  items: FailureReportApi[];
  meta: PaginationMetaApi;
}
