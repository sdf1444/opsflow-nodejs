import { describe, expect, it } from "vitest";
import { dashboardSummarySchema } from "./dashboardTypes";

describe("dashboardSummarySchema", () => {
  it("preserves role-specific summary metrics from the API", () => {
    const summary = dashboardSummarySchema.parse({
      draftCount: 0,
      submittedCount: 1,
      pendingApprovalCount: 1,
      approvedCount: 2,
      rejectedCount: 0,
      totalAssignedCount: 3,
      totalUsers: null,
      totalRequests: 4,
      totalComments: 5,
      totalAuditEntries: 6,
      recentRequests: [],
    });

    expect(summary.totalAssignedCount).toBe(3);
    expect(summary.totalUsers).toBeNull();
    expect(summary.totalRequests).toBe(4);
    expect(summary.totalComments).toBe(5);
    expect(summary.totalAuditEntries).toBe(6);
  });
});
