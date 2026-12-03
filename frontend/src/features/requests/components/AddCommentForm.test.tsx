import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AddCommentForm } from "./AddCommentForm";

describe("AddCommentForm", () => {
  it("preserves the comment when submission fails", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(false);

    render(<AddCommentForm isSubmitting={false} onSubmit={onSubmit} />);

    const commentField = screen.getByRole("textbox", { name: "Comment" });
    await user.type(commentField, "Please review this today");
    await user.click(screen.getByRole("button", { name: "Post comment" }));

    expect(onSubmit).toHaveBeenCalledWith("Please review this today");
    expect(commentField).toHaveValue("Please review this today");
  });
});
