import { apiClient } from '@/lib/api-client';
import { dayStartInUtc, nextDay } from '@/lib/timezone';

export interface ListQueryParams {
  page?: number;
  pageSize?: number;
  // Keyed by operator and field, such as "contains:reportedDomain".
  filter?: Record<string, string>;
  sort?: Record<string, 'asc' | 'desc'>;
}

/**
 * The query string of a paginated listing, in the form the backend reads:
 * filter[operator:field]=value and sort[field]=direction.
 */
export function listQueryString(params: ListQueryParams): string {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.append('page', String(params.page));
  if (params.pageSize) searchParams.append('pageSize', String(params.pageSize));
  Object.entries(params.filter ?? {}).forEach(([key, value]) => searchParams.append(`filter[${key}]`, value));
  Object.entries(params.sort ?? {}).forEach(([key, value]) => searchParams.append(`sort[${key}]`, value));
  const query = searchParams.toString();

  return query ? `?${query}` : '';
}

/**
 * Saves text the browser already holds as a file.
 */
export function saveTextFile(content: string, filename: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Downloads an export the backend writes, such as /v1/tls/reports/export,
 * of what the filters select.
 */
export async function downloadExport(endpoint: string, format: 'csv' | 'json', filter: Record<string, string>, fallbackName: string): Promise<void> {
  const searchParams = new URLSearchParams({ format });
  Object.entries(filter).forEach(([key, value]) => searchParams.append(`filter[${key}]`, value));
  const { blob, filename } = await apiClient.getFile(`${endpoint}?${searchParams.toString()}`);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename ?? `${fallbackName}.${format}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * The date filters hold calendar days in the display time zone, as
 * gte:beginDate for the first day and lte:endDate for the last. The API
 * compares UTC moments, so the range runs from the start of its first day to
 * the start of the day after its last one, and a report matches when its own
 * period overlaps that range: it ends after the range starts and begins before
 * the range ends.
 */
export function periodFiltersToUtc(filters: Record<string, string>, timezone: string): Record<string, string> {
  const result = { ...filters };
  const firstDay = result['gte:beginDate'];
  const lastDay = result['lte:endDate'];
  delete result['gte:beginDate'];
  delete result['lte:endDate'];
  if (firstDay) {
    result['gt:endDate'] = dayStartInUtc(firstDay, timezone);
  }
  if (lastDay) {
    result['lt:beginDate'] = dayStartInUtc(nextDay(lastDay), timezone);
  }
  return result;
}

/**
 * The same for a single moment, such as when a report arrived: gte:field and
 * lte:field hold the first and last calendar day it may fall on.
 */
export function momentFiltersToUtc(filters: Record<string, string>, field: string, timezone: string): Record<string, string> {
  const result = { ...filters };
  const firstDay = result[`gte:${field}`];
  const lastDay = result[`lte:${field}`];
  delete result[`gte:${field}`];
  delete result[`lte:${field}`];
  if (firstDay) {
    result[`gte:${field}`] = dayStartInUtc(firstDay, timezone);
  }
  if (lastDay) {
    result[`lt:${field}`] = dayStartInUtc(nextDay(lastDay), timezone);
  }
  return result;
}
