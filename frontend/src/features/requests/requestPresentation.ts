import type { RequestCategory, RequestStatus } from "./requestTypes";

const statusLabels: Record<RequestStatus, string> = {
  Draft: "Draft",
  Submitted: "Submitted",
  UnderReview: "Under review",
  Approved: "Approved",
  Rejected: "Rejected",
  Cancelled: "Cancelled",
};

export function requestStatusLabel(status: RequestStatus): string {
  return statusLabels[status];
}

export function requestCategoryLabel(category: RequestCategory): string {
  return category === "SoftwareAccess" ? "Software access" : category;
}

export function formatRequestDate(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}
