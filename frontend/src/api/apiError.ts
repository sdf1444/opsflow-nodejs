import { isAxiosError } from "axios";
import { ZodError } from "zod";

export type ApiError = {
  message: string;
  status?: number;
  details?: unknown;
  validationErrors?: string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toValidationErrors(payload: unknown): string[] | undefined {
  if (!isRecord(payload)) {
    return undefined;
  }

  const errors = payload.errors;
  if (!isRecord(errors)) {
    return undefined;
  }

  const messages = Object.values(errors)
    .flatMap((entry) => (Array.isArray(entry) ? entry : []))
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  return messages.length > 0 ? messages : undefined;
}

function toProblemMessage(payload: unknown): string | null {
  if (typeof payload === "string") {
    const text = payload.trim();
    return text.length > 0 ? text : null;
  }

  if (!isRecord(payload)) {
    return null;
  }

  if (typeof payload.detail === "string" && payload.detail.trim().length > 0) {
    return payload.detail.trim();
  }

  if (typeof payload.title === "string" && payload.title.trim().length > 0) {
    return payload.title.trim();
  }

  const validationErrors = toValidationErrors(payload);
  if (validationErrors && validationErrors.length > 0) {
    return validationErrors[0];
  }

  return null;
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ZodError) {
    return {
      message: "The server returned an invalid response. Please try again later.",
    };
  }

  if (isAxiosError(error)) {
    if (error.response) {
      const validationErrors = toValidationErrors(error.response.data);

      return {
        message: toProblemMessage(error.response.data) ?? "An API error occurred.",
        status: error.response.status,
        details: error.response.data,
        validationErrors,
      };
    }

    if (error.request) {
      return {
        message: "Unable to reach the API. Please check the backend is running.",
      };
    }
  }

  return {
    message: "Unexpected error occurred.",
  };
}
