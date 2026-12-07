import { ApiError, apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/lib/api-config';
import { appConfig, mockDelay } from '@/lib/app-config';
import type { McpTokenScope, OAuthAuthorizationApi, OAuthRedirectApi } from '@/types/api';

/**
 * An authorization request DMARCo refused. redirectTo is set when the app
 * should hear of it, and is safe to send the browser to.
 */
export class OAuthRequestError extends Error {
  constructor(message: string, public redirectTo: string | null) {
    super(message);
    this.name = 'OAuthRequestError';
  }
}

const asOAuthError = (error: unknown): unknown => {
  if (error instanceof ApiError && error.status === 400 && error.details) {
    const { error_description: description, redirectTo } = error.details;
    return new OAuthRequestError(
      typeof description === 'string' ? description : error.message,
      typeof redirectTo === 'string' ? redirectTo : null,
    );
  }
  return error;
};

export const oauthService = {
  // search is the query the app sent the browser here with, passed on as it came.
  async getAuthorization(search: string): Promise<OAuthAuthorizationApi> {
    if (appConfig.mockMode) {
      await mockDelay();
      const params = new URLSearchParams(search);
      if (!params.get('client_id')) {
        throw new OAuthRequestError('DMARCo does not know this app. Remove it in the app, and connect it again.', null);
      }
      return {
        clientName: 'Claude',
        redirectHost: 'claude.ai',
        asksToWrite: (params.get('scope') ?? '').split(' ').includes('dmarco:write'),
      };
    }
    try {
      return await apiClient.get<OAuthAuthorizationApi>(`${API_ENDPOINTS.oauthAuthorization}${search}`);
    } catch (error) {
      throw asOAuthError(error);
    }
  },

  // access is null to refuse the app.
  async decide(params: Record<string, string>, access: McpTokenScope | null): Promise<OAuthRedirectApi> {
    if (appConfig.mockMode) {
      await mockDelay();
      return { redirectTo: '/platform?tab=ai' };
    }
    try {
      return await apiClient.post<OAuthRedirectApi>(API_ENDPOINTS.oauthAuthorization, { params, access });
    } catch (error) {
      throw asOAuthError(error);
    }
  },
};
