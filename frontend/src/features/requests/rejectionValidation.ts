export function getRejectionReasonError(reason: string): string | null {
  const length = reason.trim().length;
  if (length === 0) return "Reason is required.";
  if (length < 5) return "Reason must be at least 5 characters.";
  if (length > 1000) return "Reason cannot exceed 1000 characters.";
  return null;
}
