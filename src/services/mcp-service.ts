import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/lib/api-config';
import { appConfig, mockDelay } from '@/lib/app-config';
import { mockMcpConnections, mockMcpTokens } from '@/lib/mock-data';
import type { ApiDateObject, McpAccessTokenApi, McpConnectionApi, McpTokenScope } from '@/types/api';

let currentMockTokens: McpAccessTokenApi[] = mockMcpTokens.map((token) => ({ ...token }));
let currentMockConnections: McpConnectionApi[] = mockMcpConnections.map((connection) => ({ ...connection }));

const mockNow = (): ApiDateObject => ({
  date: new Date().toISOString().replace('T', ' ').replace('Z', '000'),
  timezone_type: 3,
  timezone: 'UTC',
});

const randomString = (length: number, alphabet: string): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
};

const LOWER = 'abcdefghijklmnopqrstuvwxyz0123456789';
const MIXED = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export const mcpService = {
  async getTokens(): Promise<McpAccessTokenApi[]> {
    if (appConfig.mockMode) {
      await mockDelay();
      return currentMockTokens;
    }
    return apiClient.get<McpAccessTokenApi[]>(API_ENDPOINTS.mcpTokens);
  },

  async createToken(name: string, scope: McpTokenScope): Promise<McpAccessTokenApi> {
    if (appConfig.mockMode) {
      const lookup = randomString(16, LOWER);
      const token: McpAccessTokenApi = {
        id: crypto.randomUUID(),
        name: name.trim(),
        preview: `dmarco_mcp_${lookup}_…`,
        scope,
        createdAt: mockNow(),
        lastUsedAt: null,
        token: null,
      };
      currentMockTokens = [...currentMockTokens, token];
      return { ...token, token: `dmarco_mcp_${lookup}_${randomString(40, MIXED)}` };
    }
    return apiClient.post<McpAccessTokenApi>(API_ENDPOINTS.mcpTokens, { name, scope });
  },

  async revokeToken(id: string): Promise<void> {
    if (appConfig.mockMode) {
      currentMockTokens = currentMockTokens.filter((token) => token.id !== id);
      return;
    }
    await apiClient.delete<void>(API_ENDPOINTS.mcpTokenById(id));
  },

  async getConnections(): Promise<McpConnectionApi[]> {
    if (appConfig.mockMode) {
      await mockDelay();
      return currentMockConnections;
    }
    return apiClient.get<McpConnectionApi[]>(API_ENDPOINTS.mcpConnections);
  },

  async disconnect(id: string): Promise<void> {
    if (appConfig.mockMode) {
      currentMockConnections = currentMockConnections.filter((connection) => connection.id !== id);
      return;
    }
    await apiClient.delete<void>(API_ENDPOINTS.mcpConnectionById(id));
  },
};
