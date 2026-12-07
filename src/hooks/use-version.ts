import { useQuery } from '@tanstack/react-query';
import { platformService } from '@/services/platform-service';
import { dashboardVersion, isNewer, normalizeVersion } from '@/lib/app-version';

export const VERSION_QUERY_KEY = ['platform', 'version'] as const;

export interface VersionInfo {
  // What the sidebar shows: the dashboard's version, else the backend's.
  version: string | null;
  dashboard: string | null;
  backend: string | null;
  // The newest release that is ahead of what runs, when there is one.
  update: string | null;
}

// The backend asks GitHub at most once a day, so an hour here is plenty.
const STALE_MS = 60 * 60 * 1000;

export function useVersion(): VersionInfo {
  const { data } = useQuery({
    queryKey: VERSION_QUERY_KEY,
    queryFn: () => platformService.getVersion(),
    staleTime: STALE_MS,
    refetchOnWindowFocus: false,
    retry: false,
  });

  const backend = normalizeVersion(data?.version);
  const candidates = [
    isNewer(data?.latestDashboard, dashboardVersion) ? data?.latestDashboard : null,
    isNewer(data?.latestBackend, backend) ? data?.latestBackend : null,
  ]
    .map((version) => normalizeVersion(version))
    .filter((version): version is string => version !== null);
  const update = candidates.reduce<string | null>((newest, version) => (newest === null || isNewer(version, newest) ? version : newest), null);

  return {
    version: dashboardVersion ?? backend,
    dashboard: dashboardVersion,
    backend,
    update,
  };
}
