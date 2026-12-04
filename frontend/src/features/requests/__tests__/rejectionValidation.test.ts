import { describe, expect, it } from "vitest";
import { getRejectionReasonError } from "../rejectionValidation";

describe("rejection reason validation", () => {
  it("uses the trimmed reason and enforces both length limits", () => {
    expect(getRejectionReasonError("   ")).toBe("Reason is required.");
    expect(getRejectionReasonError(" 1234 ")).toBe("Reason must be at least 5 characters.");
    expect(getRejectionReasonError(" 12345 ")).toBeNull();
    expect(getRejectionReasonError("x".repeat(1000))).toBeNull();
    expect(getRejectionReasonError("x".repeat(1001))).toBe("Reason cannot exceed 1000 characters.");
  });
});
