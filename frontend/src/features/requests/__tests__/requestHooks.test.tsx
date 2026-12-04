import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { createTestQueryClient } from "../../../test/render";
import { server } from "../../../test/server";
import { useRequests } from "../requestHooks";
import { useRequestDetail } from "../detail/requestDetailHooks";
import { useRequestListState } from "../useRequestListState";

function createWrapper() {
  const queryClient = createTestQueryClient();

  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe("request hooks", () => {
  it.each(["", "Submitted"] as const)("preserves list filters and resets to status %s", (defaultStatus) => {
    vi.useFakeTimers();
    try {
      const { result, unmount } = renderHook(() => useRequestListState(defaultStatus));
      act(() => vi.advanceTimersByTime(350));
      act(() => {
        result.current.setPage(3);
        result.current.setSearchInput("laptop");
      });
      expect(result.current.params.page).toBe(3);
      expect(result.current.params.search).toBeUndefined();
      act(() => vi.advanceTimersByTime(350));
      expect(result.current.params.search).toBe("laptop");
      expect(result.current.params.page).toBe(1);

      act(() => {
        result.current.handleStatusChange("Approved");
        result.current.handleCategoryChange("Training");
        result.current.handleSortChange("title");
      });
      expect(result.current.params).toMatchObject({
        status: "Approved", category: "Training", sortBy: "title", sortDirection: "asc",
      });
      act(() => result.current.clearFilters());
      expect(result.current.params).toMatchObject({
        page: 1, search: undefined, status: defaultStatus || undefined, category: undefined,
        sortBy: "title", sortDirection: "asc",
      });
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("useRequests returns paged data", async () => {
    const { result } = renderHook(
      () =>
        useRequests({
          page: 1,
          pageSize: 10,
          sortBy: "updatedAt",
          sortDirection: "desc",
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.items.length).toBeGreaterThan(0);
  });

  it("useRequestDetail returns detail data", async () => {
    const { result } = renderHook(() => useRequestDetail("request-1"), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.id).toBe("request-1");
  });

  it("useRequestDetail returns error on missing request", async () => {
    server.use(http.get("*/requests/request-404", async () => HttpResponse.json({ title: "Not found" }, { status: 404 })));

    const { result } = renderHook(() => useRequestDetail("request-404"), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
