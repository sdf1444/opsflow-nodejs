import { get } from "../../api/request";
import { buildRequestQueryString } from "../requests/requestQuery";
import { approvalQueueResponseSchema, type ApprovalQueueParams } from "./approvalTypes";

export function getApprovalQueue(params: ApprovalQueueParams) {
  const queryString = buildRequestQueryString(params);

  return get(`/approvals?${queryString}`, approvalQueueResponseSchema);
}
