import { z } from "zod";

export type SortDirection = "asc" | "desc";

export const requestStatusSchema = z.enum([
  "Draft",
  "Submitted",
  "UnderReview",
  "Approved",
  "Rejected",
  "Cancelled",
]);

export const requestCategorySchema = z.enum([
  "Equipment",
  "Training",
  "SoftwareAccess",
  "Expense",
  "Leave",
  "Other",
]);

export type RequestStatus = z.infer<typeof requestStatusSchema>;
export type RequestCategory = z.infer<typeof requestCategorySchema>;

export const requestListItemSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  description: z.string(),
  category: requestCategorySchema,
  status: requestStatusSchema,
  createdByName: z.string(),
  assignedReviewerName: z.string().nullable(),
  createdByUserId: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
  submittedAt: z.string().nullable(),
  reviewedAt: z.string().nullable(),
  assignedReviewerId: z.string().nullable(),
});

export type RequestListItem = z.infer<typeof requestListItemSchema>;

export type RequestTableItem = Pick<
  RequestListItem,
  | "id"
  | "title"
  | "description"
  | "category"
  | "status"
  | "createdByName"
  | "assignedReviewerName"
  | "updatedAt"
>;

export type PaginatedResponse<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

export function paginatedResponseSchema<T extends z.ZodType>(itemSchema: T) {
  return z.object({
    items: z.array(itemSchema),
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    totalCount: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  });
}

export type RequestListParams = {
  page: number;
  pageSize: number;
  search?: string;
  status?: RequestStatus;
  category?: RequestCategory;
  sortBy: "updatedAt" | "createdAt" | "title" | "status";
  sortDirection: SortDirection;
};

export interface CreateRequestRequest {
  title: string;
  description: string;
  category: RequestCategory;
  submit: boolean;
}

export const createRequestResponseSchema = z.object({
  id: z.string().min(1),
  status: requestStatusSchema,
});

export type CreateRequestResponse = z.infer<typeof createRequestResponseSchema>;

export const requestUserSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  email: z.string().email(),
});

export type RequestUserSummary = z.infer<typeof requestUserSummarySchema>;

export const requestCommentSchema = z.object({
  id: z.string().min(1),
  content: z.string(),
  createdAt: z.string(),
  author: requestUserSummarySchema,
});

export type RequestComment = z.infer<typeof requestCommentSchema>;

export const requestAuditEntrySchema = z.object({
  id: z.string().min(1),
  action: z.string(),
  description: z.string().nullable(),
  createdAt: z.string(),
  performedBy: requestUserSummarySchema,
});

export type RequestAuditEntry = z.infer<typeof requestAuditEntrySchema>;

export const requestDetailSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  description: z.string(),
  category: requestCategorySchema,
  status: requestStatusSchema,
  createdBy: requestUserSummarySchema,
  assignedReviewer: requestUserSummarySchema.nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  submittedAt: z.string().nullable(),
  reviewedAt: z.string().nullable(),
  cancelledAt: z.string().nullable(),
  rejectionReason: z.string().nullable(),
  comments: z.array(requestCommentSchema),
  auditLogs: z.array(requestAuditEntrySchema),
});

export type RequestDetail = z.infer<typeof requestDetailSchema>;

export type AddCommentRequest = {
  content: string;
};

export type RejectRequestRequest = {
  reason: string;
};