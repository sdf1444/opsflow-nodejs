import { z } from "zod";

export const userRoleSchema = z.enum(["Employee", "Manager", "Admin"]);

export type UserRole = z.infer<typeof userRoleSchema>;

export type LoginRequest = {
  email: string;
  password: string;
};

export type RegisterRequest = {
  name: string;
  email: string;
  password: string;
};

export const authResponseSchema = z.object({
  token: z.string().min(1),
  email: z.string().email(),
  name: z.string(),
  role: userRoleSchema,
});

export type AuthResponse = z.infer<typeof authResponseSchema>;

export const currentUserResponseSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  name: z.string(),
  role: userRoleSchema,
});

export type CurrentUserResponse = z.infer<typeof currentUserResponseSchema>;
