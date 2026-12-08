import type { DashboardPeriodApi } from '@/types/api';

const formatDay = (value: string, withYear: boolean): string => {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(withYear ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  });
};

// "Jun 14 – Jun 20", or with the year on the end: "Jun 14 – Jun 20, 2024".
export function formatDayRange(start: string, end: string, withYear = false): string {
  return `${formatDay(start, false)} – ${formatDay(end, withYear)}`;
}

// What a trend compares with, such as "vs Jun 7 – Jun 13". A period that
// report retention cut short has nothing fair to compare with.
export function comparisonLabel(period: DashboardPeriodApi | null): string {
  if (!period) {
    return 'vs last period';
  }

  return `vs ${formatDayRange(period.previousStart, period.previousEnd)}`;
}
