import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/lib/api-config';
import { appConfig, mockDelay } from '@/lib/app-config';
import { downloadExport, listQueryString, type ListQueryParams } from '@/lib/list-query';
import { mockTlsReports } from '@/lib/mock-data';
import type { TlsReportApi, TlsReportsResponse } from '@/types/tls';
import type { BulkDeleteReportsResponse } from '@/types/api';

const mockList = (params: ListQueryParams): TlsReportsResponse => {
  const domain = (params.filter?.['contains:policies.policyDomain'] ?? '').toLowerCase();
  const items = mockTlsReports
    .filter((report) => !domain || report.policyDomains.some((name) => name.includes(domain)))
    .map((report) => ({ ...report, policies: null }));
  const pageSize = params.pageSize ?? 25;
  const page = params.page ?? 1;

  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    meta: { pageCount: Math.max(1, Math.ceil(items.length / pageSize)), totalCount: items.length, filterableFields: [], sortableFields: [] },
  };
};

export const tlsReportsService = {
  async getReports(params: ListQueryParams = {}): Promise<TlsReportsResponse> {
    if (appConfig.mockMode) {
      await mockDelay();
      return mockList(params);
    }
    return apiClient.get<TlsReportsResponse>(`${API_ENDPOINTS.tlsReports}${listQueryString(params)}`);
  },

  async getReport(id: string): Promise<TlsReportApi> {
    if (appConfig.mockMode) {
      await mockDelay();
      const report = mockTlsReports.find((candidate) => candidate.id === id);
      if (!report) throw new Error('Report not found');
      return report;
    }
    return apiClient.get<TlsReportApi>(API_ENDPOINTS.tlsReportById(id));
  },

  async getReportJson(id: string): Promise<string> {
    if (appConfig.mockMode) {
      await mockDelay();
      return JSON.stringify(mockTlsReports.find((report) => report.id === id) ?? {}, null, 2);
    }
    return apiClient.getText(API_ENDPOINTS.tlsReportJson(id));
  },

  async deleteReport(id: string): Promise<void> {
    if (appConfig.mockMode) {
      await mockDelay();
      const index = mockTlsReports.findIndex((report) => report.id === id);
      if (index !== -1) mockTlsReports.splice(index, 1);
      return;
    }
    await apiClient.delete<void>(API_ENDPOINTS.tlsReportById(id));
  },

  async deleteReports(ids: string[]): Promise<BulkDeleteReportsResponse> {
    if (appConfig.mockMode) {
      await mockDelay();
      const selected = new Set(ids);
      const remaining = mockTlsReports.filter((report) => !selected.has(report.id));
      const deletedCount = mockTlsReports.length - remaining.length;
      mockTlsReports.splice(0, mockTlsReports.length, ...remaining);
      return { deletedCount };
    }
    return apiClient.delete<BulkDeleteReportsResponse>(API_ENDPOINTS.tlsReports, { body: JSON.stringify({ ids }) });
  },

  /**
   * Downloads what the filters select, as CSV or JSON.
   */
  async exportReports(format: 'csv' | 'json', filter: Record<string, string> = {}): Promise<void> {
    if (appConfig.mockMode) {
      await mockDelay();
      return;
    }
    await downloadExport(API_ENDPOINTS.tlsReportsExport, format, filter, 'tls-reports');
  },
};
