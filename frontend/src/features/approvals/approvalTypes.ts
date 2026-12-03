import type { RequestListParams } from "../requests/requestTypes";
import {
  paginatedResponseSchema,
  requestCategorySchema,
  requestStatusSchema,
} from "../requests/requestTypes";
import { z } from "zod";

export const approvalQueueItemSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  category: requestCategorySchema,
  status: requestStatusSchema,
  createdByName: z.string(),
  submittedAt: z.string(),
  updatedAt: z.string(),
});

export type ApprovalQueueItem = z.infer<typeof approvalQueueItemSchema>;

export const approvalQueueSummarySchema = z.object({
  pending: z.number().int().nonnegative(),
  overdue: z.number().int().nonnegative(),
});

export type ApprovalQueueSummary = z.infer<typeof approvalQueueSummarySchema>;

export const approvalQueueResponseSchema = paginatedResponseSchema(approvalQueueItemSchema).extend({
  summary: approvalQueueSummarySchema,
});

export type ApprovalQueueResponse = z.infer<typeof approvalQueueResponseSchema>;

export type ApprovalQueueParams = RequestListParams;
