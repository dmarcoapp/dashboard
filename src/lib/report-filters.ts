import type { FilterOperator, FilterValue } from '@/hooks/use-url-filters';
import { REPORT_SOURCE_META } from '@/lib/report-source';
import type { ReportSource } from '@/types/api';

// What the filter panel of a report list offers.

export interface FilterConfig {
  field: string;
  label: string;
  type: 'text' | 'number' | 'percentage' | 'date' | 'boolean' | 'select';
  operators: { value: FilterOperator; label: string }[];
  options?: { value: string; label: string }[];
}

export const TEXT_OPERATORS: FilterConfig['operators'] = [
  { value: 'contains', label: 'Contains' },
  { value: 'not_contains', label: 'Not contains' },
  { value: 'eq', label: 'Equals' },
  { value: 'neq', label: 'Not equals' },
];

export const NUMBER_OPERATORS: FilterConfig['operators'] = [
  { value: 'gte', label: '≥' },
  { value: 'lte', label: '≤' },
  { value: 'gt', label: '>' },
  { value: 'lt', label: '<' },
  { value: 'eq', label: '=' },
];

/** The channel a report came in through, as a filter on the given field. */
export function channelFilter(field: string): FilterConfig {
  return {
    field,
    label: 'Channel',
    type: 'select',
    operators: [
      { value: 'eq', label: 'Is' },
      { value: 'neq', label: 'Is not' },
    ],
    options: (Object.keys(REPORT_SOURCE_META) as ReportSource[]).map((source) => ({
      value: source,
      label: REPORT_SOURCE_META[source].label,
    })),
  };
}

export interface QuickFilter {
  label: string;
  filters: FilterValue[];
}

/** Where the date range is kept: a field and operator for each end. */
export interface DateFields {
  start: { field: string; operator: FilterOperator };
  end: { field: string; operator: FilterOperator };
}

