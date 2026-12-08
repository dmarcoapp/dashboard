import type { SourceIpInfo } from '@/types/api';

/**
 * The name to show beside a source address: the sending service when the
 * source's reverse DNS name is verified and belongs to a known one, else the
 * network owner.
 */
export function sourceLabel(info: SourceIpInfo | null | undefined): string | null {
  if (info?.hostnameVerified && info.service) {
    return info.service;
  }

  return info?.orgName ?? null;
}
