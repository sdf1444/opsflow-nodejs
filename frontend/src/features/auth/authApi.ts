import { get, post } from "../../api/request";
import type {
  LoginRequest,
  RegisterRequest,
} from "./authTypes";
import { authResponseSchema, currentUserResponseSchema } from "./authTypes";

export function login(request: LoginRequest) {
  return post("/auth/login", request, authResponseSchema);
}

export function register(request: RegisterRequest) {
  return post("/auth/register", request, authResponseSchema);
}

export function getCurrentUser() {
  return get("/auth/me", currentUserResponseSchema);
}
