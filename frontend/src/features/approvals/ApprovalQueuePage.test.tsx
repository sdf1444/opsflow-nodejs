import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { renderAsManager } from "../../test/auth";
import { buildRequest, buildRequestDetail } from "../../test/dataBuilders";
import { server } from "../../test/server";
import ApprovalQueuePage from "./ApprovalQueuePage";

it("preserves queue filters and validates and submits a trimmed rejection reason", async () => {
  const queries: URLSearchParams[] = [];
  let submittedReason: unknown;
  const item = buildRequest();
  server.use(
    http.get("*/approvals", ({ request }) => {
      queries.push(new URL(request.url).searchParams);
      return HttpResponse.json({
        items: [item],
        summary: { pending: 1, overdue: 0 },
        page: 1,
        pageSize: 10,
        totalCount: 1,
        totalPages: 1,
      });
    }),
    http.post("*/requests/:id/reject", async ({ request }) => {
      submittedReason = await request.json();
      return HttpResponse.json(buildRequestDetail({ status: "Rejected" }));
    }),
  );
  const user = userEvent.setup();
  renderAsManager(<ApprovalQueuePage />);

  await screen.findByText(item.title);
  expect(queries.at(-1)?.get("status")).toBe("Submitted");
  await user.type(screen.getByLabelText("Search requests"), "laptop");
  await waitFor(() => expect(queries.at(-1)?.get("search")).toBe("laptop"));
  await user.click(screen.getByRole("button", { name: "Clear filters" }));
  await waitFor(() => {
    expect(queries.at(-1)?.get("search")).toBeNull();
    expect(queries.at(-1)?.get("status")).toBe("Submitted");
  });

  await user.click(screen.getByRole("button", { name: `Reject ${item.title}` }));
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByRole("button", { name: "Reject" })).toBeDisabled();
  await user.type(within(dialog).getByLabelText("Reason"), "  Needs details  ");
  await user.click(within(dialog).getByRole("button", { name: "Reject" }));
  await waitFor(() => expect(submittedReason).toEqual({ reason: "Needs details" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});
