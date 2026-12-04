import { Chip } from "@mui/material";
import type { ChipProps } from "@mui/material";
import type { RequestStatus } from "../requestTypes";
import { requestStatusLabel } from "../requestPresentation";

type RequestStatusChipProps = {
  status: RequestStatus;
};

const statusColours: Record<RequestStatus, ChipProps["color"]> = {
  Draft: "default",
  Submitted: "info",
  UnderReview: "warning",
  Approved: "success",
  Rejected: "error",
  Cancelled: "default",
};

export function RequestStatusChip({ status }: RequestStatusChipProps) {
  return (
    <Chip
      label={requestStatusLabel(status)}
      color={statusColours[status]}
      size="small"
      variant={status === "Draft" || status === "Cancelled" ? "outlined" : "filled"}
    />
  );
}