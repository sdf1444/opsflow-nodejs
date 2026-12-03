import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { ZodError } from "zod";
import { getRequests, getRequestById } from "../../src/features/requests/requestApi";
import { server } from "../../src/test/server";

describe("requestApi with MSW", () => {
  it("fetches paged requests", async () => {
    const response = await getRequests({
      page: 1,
      pageSize: 10,
      sortBy: "updatedAt",
      sortDirection: "desc",
    });

    expect(response.items.length).toBeGreaterThan(0);
    expect(response.totalCount).toBeGreaterThan(0);
    expect(response.items[0].createdByUserId).toBe("user-1");
    expect(response.items[0].assignedReviewerId).toBe("user-2");
  });

  it("fetches request detail", async () => {
    const detail = await getRequestById("request-1");

    expect(detail.id).toBe("request-1");
    expect(detail.title.length).toBeGreaterThan(0);
  });

  it("rejects malformed API responses", async () => {
    server.use(
      http.get("*/requests", () =>
        HttpResponse.json({
          items: [{ id: 12 }],
          page: 1,
          pageSize: 10,
          totalCount: 1,
          totalPages: 1,
        }),
      ),
    );

    await expect(
      getRequests({
        page: 1,
        pageSize: 10,
        sortBy: "updatedAt",
        sortDirection: "desc",
      }),
    ).rejects.toBeInstanceOf(ZodError);
  });
});
