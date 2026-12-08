import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/lib/api-config';
import { appConfig, mockDelay } from '@/lib/app-config';
import { downloadExport, listQueryString, saveTextFile, type ListQueryParams } from '@/lib/list-query';
import { mockFailureReports } from '@/lib/mock-data';
import type { FailureReportApi, FailureReportsResponse } from '@/types/failure-report';
import type { BulkDeleteReportsResponse } from '@/types/api';

const mockList = (params: ListQueryParams): FailureReportsResponse => {
  const domain = (params.filter?.['contains:reportedDomain'] ?? '').toLowerCase();
  const items = mockFailureReports
    .filter((report) => !domain || (report.reportedDomain ?? '').includes(domain))
    .map((report) => ({ ...report, fields: null, originalHeaders: null }));
  const pageSize = params.pageSize ?? 25;
  const page = params.page ?? 1;

  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    meta: { pageCount: Math.max(1, Math.ceil(items.length / pageSize)), totalCount: items.length, filterableFields: [], sortableFields: [] },
  };
};

export const failureReportsService = {
  async getReports(params: ListQueryParams = {}): Promise<FailureReportsResponse> {
    if (appConfig.mockMode) {
      await mockDelay();
      return mockList(params);
    }
    return apiClient.get<FailureReportsResponse>(`${API_ENDPOINTS.failureReports}${listQueryString(params)}`);
  },

  async getReport(id: string): Promise<FailureReportApi> {
    if (appConfig.mockMode) {
      await mockDelay();
      const report = mockFailureReports.find((candidate) => candidate.id === id);
      if (!report) throw new Error('Report not found');
      return report;
    }
    return apiClient.get<FailureReportApi>(API_ENDPOINTS.failureReportById(id));
  },

  /**
   * Saves the report email as it arrived, the message that failed included.
   * It is downloaded, never shown, because that message may be HTML.
   */
  async downloadRaw(id: string): Promise<void> {
    if (appConfig.mockMode) {
      await mockDelay();
      const report = mockFailureReports.find((candidate) => candidate.id === id);
      saveTextFile(report?.originalHeaders ?? '', 'failure-report.eml', 'message/rfc822');
      return;
    }
    const { blob, filename } = await apiClient.getFile(API_ENDPOINTS.failureReportRaw(id));
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename ?? 'failure-report.eml';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  async deleteReport(id: string): Promise<void> {
    if (appConfig.mockMode) {
      await mockDelay();
      const index = mockFailureReports.findIndex((report) => report.id === id);
      if (index !== -1) mockFailureReports.splice(index, 1);
      return;
    }
    await apiClient.delete<void>(API_ENDPOINTS.failureReportById(id));
  },

  async deleteReports(ids: string[]): Promise<BulkDeleteReportsResponse> {
    if (appConfig.mockMode) {
      await mockDelay();
      const selected = new Set(ids);
      const remaining = mockFailureReports.filter((report) => !selected.has(report.id));
      const deletedCount = mockFailureReports.length - remaining.length;
      mockFailureReports.splice(0, mockFailureReports.length, ...remaining);
      return { deletedCount };
    }
    return apiClient.delete<BulkDeleteReportsResponse>(API_ENDPOINTS.failureReports, { body: JSON.stringify({ ids }) });
  },

  /**
   * Downloads what the filters select, as CSV or JSON.
   */
  async exportReports(format: 'csv' | 'json', filter: Record<string, string> = {}): Promise<void> {
    if (appConfig.mockMode) {
      await mockDelay();
      return;
    }
    await downloadExport(API_ENDPOINTS.failureReportsExport, format, filter, 'failure-reports');
  },
};
