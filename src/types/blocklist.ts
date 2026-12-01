import type { ApiDateObject, PaginationMetaApi } from './api';

export type BlocklistEntryKind = 'sender' | 'domain';

export interface BlocklistEntryApi {
  id: string;
  pattern: string | null;
  // "sender" matches the address a report email comes from, "domain" the
  // domain a report is about. Older backends leave it out.
  kind?: BlocklistEntryKind;
  createdAt: ApiDateObject | string | null;
}

export interface BlocklistEntryCreate {
  pattern: string;
  kind: BlocklistEntryKind;
}

export interface BlocklistResponse {
  items: BlocklistEntryApi[];
  meta: PaginationMetaApi;
}

export interface BlocklistBulkDeleteRequest {
  ids: string[];
}

export interface BlocklistBulkDeleteResponse {
  deletedCount: number;
}
