import { z } from "zod";
import { requestStatusSchema } from "../requests/requestTypes";

export const recentRequestSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  status: requestStatusSchema,
  updatedAt: z.string(),
  createdBy: z.string(),
});

export type RecentRequest = z.infer<typeof recentRequestSchema>;

export const dashboardSummarySchema = z.object({
  draftCount: z.number().int().nonnegative(),
  submittedCount: z.number().int().nonnegative(),
  pendingApprovalCount: z.number().int().nonnegative(),
  approvedCount: z.number().int().nonnegative(),
  rejectedCount: z.number().int().nonnegative(),
  totalAssignedCount: z.number().int().nonnegative().nullable().optional(),
  totalUsers: z.number().int().nonnegative().nullable().optional(),
  totalRequests: z.number().int().nonnegative().nullable().optional(),
  totalComments: z.number().int().nonnegative().nullable().optional(),
  totalAuditEntries: z.number().int().nonnegative().nullable().optional(),
  recentRequests: z.array(recentRequestSchema),
});

export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
