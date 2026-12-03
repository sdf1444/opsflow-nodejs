import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setAccessToken } from "../../api/authToken";
import ProtectedRoute from "../../components/ProtectedRoute";
import { AuthProvider } from "./authContext";
import { getCurrentUser } from "./authApi";
import { buildUser } from "../../test/dataBuilders";

vi.mock("./authApi", () => ({
  getCurrentUser: vi.fn(),
}));

describe("AuthProvider session restoration", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("preserves a stored token and allows retry after a transient failure", async () => {
    const user = userEvent.setup();
    vi.mocked(getCurrentUser)
      .mockRejectedValueOnce(new Error("Network unavailable"))
      .mockResolvedValueOnce(buildUser());
    setAccessToken("existing-token");

    render(
      <MemoryRouter>
        <AuthProvider>
          <ProtectedRoute>
            <p>Protected content</p>
          </ProtectedRoute>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText("Unable to verify your session. Check your connection and retry."))
      .toBeInTheDocument();
    expect(localStorage.getItem("opsflow_access_token")).toBe("existing-token");

    await user.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("Protected content")).toBeInTheDocument();
  });
});
