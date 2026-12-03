import { get, post } from "../../api/request";
import { buildRequestQueryString } from "./requestQuery";
import {
  createRequestResponseSchema,
  paginatedResponseSchema,
  requestCommentSchema,
  requestDetailSchema,
  requestListItemSchema,
} from "./requestTypes";
import type {
  AddCommentRequest,
  CreateRequestRequest,
  RejectRequestRequest,
  RequestListParams,
} from "./requestTypes";

export function getRequests(params: RequestListParams) {
  const queryString = buildRequestQueryString(params);

  return get(`/requests?${queryString}`, paginatedResponseSchema(requestListItemSchema));
}

export function createRequest(request: CreateRequestRequest) {
  return post("/requests", request, createRequestResponseSchema);
}

export function getRequestById(id: string) {
  return get(`/requests/${id}`, requestDetailSchema);
}

export function submitRequest(id: string) {
  return post(`/requests/${id}/submit`, undefined, requestDetailSchema);
}

export function approveRequest(id: string) {
  return post(`/requests/${id}/approve`, undefined, requestDetailSchema);
}

export function rejectRequest(id: string, request: RejectRequestRequest) {
  return post(`/requests/${id}/reject`, request, requestDetailSchema);
}

export function cancelRequest(id: string) {
  return post(`/requests/${id}/cancel`, undefined, requestDetailSchema);
}

export function addRequestComment(id: string, request: AddCommentRequest) {
  return post(`/requests/${id}/comments`, request, requestCommentSchema);
}