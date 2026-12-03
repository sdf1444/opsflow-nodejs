import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AppErrorBoundary from "../AppErrorBoundary";

function BrokenChild(): never {
  throw new Error("Render failed");
}

describe("AppErrorBoundary", () => {
  it("shows a recovery fallback when a child throws", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    try {
      render(
        <AppErrorBoundary>
          <BrokenChild />
        </AppErrorBoundary>,
      );

      expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
      expect(screen.getByRole("button", { name: "Reload application" })).toBeInTheDocument();
    } finally {
      consoleError.mockRestore();
    }
  });
});
