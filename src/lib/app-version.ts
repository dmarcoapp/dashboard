// The version of this dashboard build, and how versions compare.
//
// The release image sets VITE_APP_VERSION from the release tag. Any other
// build calls itself "dev", which is never older or newer than anything.

const VERSION_PATTERN = /^\d+(\.\d+){0,2}$/;

export const UPGRADE_URL = 'https://github.com/dmarcoapp/dmarcoapp#upgrading';
export const GITHUB_URL = 'https://github.com/dmarcoapp/dmarcoapp';

export function normalizeVersion(value: string | null | undefined): string | null {
  const version = (value ?? '').trim().replace(/^v/i, '');
  return VERSION_PATTERN.test(version) ? version : null;
}

export const dashboardVersion: string | null = normalizeVersion(import.meta.env.VITE_APP_VERSION);

// Negative when a is older than b, positive when newer. "0.10" equals "0.10.0".
export function compareVersions(a: string, b: string): number {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

// Whether latest is a newer release than current. False when either is unknown.
export function isNewer(latest: string | null | undefined, current: string | null | undefined): boolean {
  const l = normalizeVersion(latest);
  const c = normalizeVersion(current);
  return l !== null && c !== null && compareVersions(l, c) > 0;
}
