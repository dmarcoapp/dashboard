import { z } from 'zod';
import type { DashboardApi } from '@/types/api';

const EMPTY_SOURCE_IP_INFO = {
  orgName: null,
  orgCountry: null,
  orgAbuseEmail: null,
  orgTechEmail: null,
} as const;

export const sourceIpInfoSchema = z.object({
  orgName: z.string().nullable(),
  orgCountry: z.string().nullable(),
  orgAbuseEmail: z.string().nullable(),
  orgTechEmail: z.string().nullable(),
  hostname: z.string().nullish(),
  hostnameVerified: z.boolean().optional(),
  service: z.string().nullish(),
});

export const topIpAggregateSchema = z.object({
  sourceIp: z.string().nullable(),
  count: z.number(),
  sourceIpInfo: sourceIpInfoSchema
    .nullish()
    .transform((value) => value ?? { ...EMPTY_SOURCE_IP_INFO }),
});

const topReportingOrganizationSchema = z.object({
  reportingOrganization: z.string().nullable(),
  count: z.number(),
});

const sourceCountryDistributionItemSchema = z.object({
  country: z.string().nullable(),
  count: z.number(),
});

const complianceSchema = z.object({
  dmarc: z.number(),
  dkim: z.number(),
  spf: z.number(),
});

const reportCountSchema = z.object({ count: z.number(), trend: z.number() });

const domainSchema = z.object({
  domain: z.string(),
  domainId: z.string().nullable(),
  policy: z.string().nullable(),
  previousPolicy: z.string().nullable(),
  isNew: z.boolean(),
  needsAttention: z.boolean(),
  messages: z.number(),
  passRate: z.number().nullable(),
  failedDelivered: z.number(),
  blocked: z.number(),
  previousMessages: z.number().nullable(),
  passRateChangePoints: z.number().nullable(),
});

export const dashboardApiSchema = z.object({
  reportCount: z.number(),
  reportTrend: z.number(),
  messageCount: z.number(),
  messageTrend: z.number(),
  passRate: z.number(),
  passTrend: z.number(),
  threatsBlockedCount: z.number(),
  threatsBlockedTrend: z.number(),
  messageCountByDate: z.record(z.string(), z.number()),
  threatCountByDate: z.record(z.string(), z.number()),
  compliance: complianceSchema,
  complianceTrend: complianceSchema,
  newDomainCount: z.number(),
  newDomainTrend: z.number(),
  newDomains: z.array(z.string()),
  topOffenders: z.array(topIpAggregateSchema),
  topSenders: z.array(topIpAggregateSchema),
  topReportingOrganizations: z.array(topReportingOrganizationSchema),
  sourceCountryDistribution: z.array(sourceCountryDistributionItemSchema),
  tls: z
    .object({
      successfulSessions: z.number(),
      failedSessions: z.number(),
      failedTrend: z.number(),
      domains: z.array(z.object({ domain: z.string(), successfulSessions: z.number(), failedSessions: z.number() })),
      failureReasons: z.array(z.object({ resultType: z.string().nullable(), sessions: z.number() })).default([]),
      policies: z
        .object({
          types: z.array(z.object({ policyType: z.string(), domains: z.number(), sessions: z.number() })),
          withoutPolicy: z.array(z.object({ domain: z.string(), sessions: z.number() })),
          withoutPolicyCount: z.number(),
        })
        .default({ types: [], withoutPolicy: [], withoutPolicyCount: 0 }),
    })
    .default({
      successfulSessions: 0,
      failedSessions: 0,
      failedTrend: 0,
      domains: [],
      failureReasons: [],
      policies: { types: [], withoutPolicy: [], withoutPolicyCount: 0 },
    }),
  failureReports: z
    .object({
      count: z.number(),
      trend: z.number(),
      domains: z.array(z.object({ domain: z.string().nullable(), count: z.number() })),
      authFailures: z.array(z.object({ authFailure: z.string().nullable(), count: z.number() })).default([]),
      sources: z.array(sourceIpInfoSchema.extend({ ip: z.string(), count: z.number(), domains: z.number() })).default([]),
    })
    .default({ count: 0, trend: 0, domains: [], authFailures: [], sources: [] }),
  period: z
    .object({
      start: z.string(),
      end: z.string(),
      previousStart: z.string(),
      previousEnd: z.string(),
      comparable: z.boolean(),
    })
    .nullish()
    .transform((value) => value ?? null),
  reports: z
    .object({ aggregate: reportCountSchema, tls: reportCountSchema, failure: reportCountSchema })
    .optional(),
  failedDeliveredCount: z.number().default(0),
  failedDeliveredTrend: z.number().default(0),
  failedDeliveredCountByDate: z.record(z.string(), z.number()).default({}),
  domains: z.array(domainSchema).default([]),
  intake: z
    .object({
      reportAddress: z.string().nullable(),
      lastReceived: z.object({ aggregate: z.string().nullable(), tls: z.string().nullable(), failure: z.string().nullable() }),
      mailboxes: z.array(
        z.object({
          name: z.string(),
          failing: z.boolean(),
          consecutiveFailures: z.number(),
          lastSuccessAt: z.string().nullable(),
        }),
      ),
    })
    .nullish()
    .transform((value) => value ?? null),
}).transform((value) => ({
  ...value,
  // An older backend counts only aggregate reports and does not split them.
  reports: value.reports ?? {
    aggregate: { count: value.reportCount, trend: value.reportTrend },
    tls: { count: 0, trend: 0 },
    failure: { count: value.failureReports.count, trend: value.failureReports.trend },
  },
}));

export const parseDashboardApi = (data: unknown): DashboardApi =>
  dashboardApiSchema.parse(data) as DashboardApi;
