import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/lib/api-config';
import { appConfig, mockDelay } from '@/lib/app-config';
import type { DomainApi, DomainDeleteResponse, DomainsResponse } from '@/types/domain';

export interface DomainsQueryParams {
  page?: number;
  pageSize?: number;
  filter?: Record<string, string>;
  sort?: Record<string, 'asc' | 'desc'>;
}

// Mock data for development
let mockDomains: DomainApi[] = [
  {
    id: '1',
    domain: 'example.com',
    createdAt: { date: '2025-11-15 09:00:00.000000', timezone_type: 3, timezone: 'UTC' },
    lastChecked: { date: '2025-12-28 10:00:00.000000', timezone_type: 3, timezone: 'UTC' },
    lastReportAt: { date: '2025-12-28 06:12:00.000000', timezone_type: 3, timezone: 'UTC' },
    dmarcRecord: 'v=DMARC1; p=quarantine; rua=mailto:dmarc-aggregate-reports-very-long-address@an-example-organization-with-a-long-name.example,mailto:secondary-dmarc-reports@another-very-long-domain-name-for-testing.example; ruf=mailto:forensics-detailed-reports@an-example-organization-with-a-long-name.example; adkim=s; aspf=s; pct=100; fo=1; ri=86400',
    isConfiguredCorrectly: true,
    protectionLevel: 'moderate',
  },
  {
    id: '2',
    domain: 'example.net',
    createdAt: { date: '2025-10-20 14:30:00.000000', timezone_type: 3, timezone: 'UTC' },
    lastChecked: { date: '2025-12-27 15:30:00.000000', timezone_type: 3, timezone: 'UTC' },
    lastReportAt: { date: '2025-12-27 04:40:00.000000', timezone_type: 3, timezone: 'UTC' },
    dmarcRecord: 'v=DMARC1; p=reject; sp=reject; rua=mailto:dmarc-reports@example.net; adkim=r; aspf=r; pct=100',
    isConfiguredCorrectly: false,
    protectionLevel: 'strong',
  },
  {
    id: '3',
    domain: 'mail.example',
    createdAt: { date: '2025-12-01 11:15:00.000000', timezone_type: 3, timezone: 'UTC' },
    lastChecked: { date: '2025-12-26 08:45:00.000000', timezone_type: 3, timezone: 'UTC' },
    lastReportAt: { date: '2025-12-20 07:05:00.000000', timezone_type: 3, timezone: 'UTC' },
    dmarcRecord: 'v=DMARC1; p=none; rua=mailto:postmaster@mail.example',
    isConfiguredCorrectly: true,
    protectionLevel: 'weak',
  },
  {
    id: '4',
    domain: 'expired.example',
    createdAt: { date: '2025-09-02 10:00:00.000000', timezone_type: 3, timezone: 'UTC' },
    lastChecked: { date: '2025-12-28 03:10:00.000000', timezone_type: 3, timezone: 'UTC' },
    lastReportAt: { date: '2025-12-02 05:30:00.000000', timezone_type: 3, timezone: 'UTC' },
    dmarcRecord: 'v=DMARC1; p=none; rua=mailto:postmaster@expired.example',
    isConfiguredCorrectly: false,
    protectionLevel: 'weak',
    missingSince: { date: '2025-12-24 03:05:00.000000', timezone_type: 3, timezone: 'UTC' },
    inactiveSince: { date: '2025-12-26 03:08:00.000000', timezone_type: 3, timezone: 'UTC' },
  },
];

export const domainsService = {
  async getDomains(params: DomainsQueryParams = {}): Promise<DomainsResponse> {
    if (appConfig.mockMode) {
      await mockDelay();
      let filtered = [...mockDomains];
      
      // Apply search filter
      if (params.filter?.['contains:domain']) {
        const search = params.filter['contains:domain'].toLowerCase();
        filtered = filtered.filter(d => d.domain?.toLowerCase().includes(search));
      }
      
      const page = params.page || 1;
      const pageSize = params.pageSize || 10;
      const start = (page - 1) * pageSize;
      const items = filtered.slice(start, start + pageSize);
      
      return {
        items,
        meta: {
          pageCount: Math.ceil(filtered.length / pageSize),
          totalCount: filtered.length,
          filterableFields: ['domain'],
          sortableFields: ['domain', 'lastChecked', 'lastReportAt'],
        },
      };
    }

    const searchParams = new URLSearchParams();
    
    if (params.page) {
      searchParams.append('page', String(params.page));
    }
    if (params.pageSize) {
      searchParams.append('pageSize', String(params.pageSize));
    }
    if (params.filter) {
      Object.entries(params.filter).forEach(([key, value]) => {
        searchParams.append(`filter[${key}]`, value);
      });
    }
    if (params.sort) {
      Object.entries(params.sort).forEach(([key, value]) => {
        searchParams.append(`sort[${key}]`, value);
      });
    }

    const queryString = searchParams.toString();
    const endpoint = queryString 
      ? `${API_ENDPOINTS.domains}?${queryString}` 
      : API_ENDPOINTS.domains;
    
    return apiClient.get<DomainsResponse>(endpoint);
  },

  async getDomainById(id: string): Promise<DomainApi> {
    if (appConfig.mockMode) {
      await mockDelay();
      const found = mockDomains.find(d => d.id === id || d.domain === id);
      if (found) return found;
      throw new Error('Domain not found');
    }
    return apiClient.get<DomainApi>(API_ENDPOINTS.domainById(id));
  },

  // Reads the domain's DMARC record from DNS now. The backend refuses it
  // with a 429 for a minute after the domain's last check.
  async checkDomain(id: string): Promise<DomainApi> {
    if (appConfig.mockMode) {
      await mockDelay();
      const found = mockDomains.find(d => d.id === id || d.domain === id);
      if (!found) throw new Error('Domain not found');
      found.lastChecked = new Date().toISOString();
      return { ...found };
    }
    return apiClient.post<DomainApi>(API_ENDPOINTS.domainCheck(id));
  },

  // Deletes the domain with every report about it. With blocklist, the
  // backend also puts the domain on the blocklist, so its later reports are
  // dropped instead of bringing it back.
  async deleteDomain(id: string, blocklist: boolean): Promise<DomainDeleteResponse> {
    if (appConfig.mockMode) {
      await mockDelay();
      const before = mockDomains.length;
      mockDomains = mockDomains.filter(d => d.id !== id);
      if (mockDomains.length === before) throw new Error('Domain not found');
      return { blocklisted: blocklist, deletedReportCount: 0 };
    }
    return apiClient.delete<DomainDeleteResponse>(API_ENDPOINTS.domainById(id), {
      body: JSON.stringify({ blocklist }),
    });
  },
};
