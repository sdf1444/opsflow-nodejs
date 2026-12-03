import { api } from "./client";
import type { z } from "zod";

export async function get<TSchema extends z.ZodType>(
  url: string,
  schema: TSchema,
): Promise<z.output<TSchema>> {
  const response = await api.get<unknown>(url);
  return schema.parse(response.data);
}

export async function post<TSchema extends z.ZodType, TBody = unknown>(
  url: string,
  body: TBody | undefined,
  schema: TSchema,
): Promise<z.output<TSchema>> {
  const response = await api.post<unknown>(url, body);
  return schema.parse(response.data);
}
