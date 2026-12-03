import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from "@mui/material";
import { useState } from "react";
import { toApiError } from "../../../api/apiError";

type QuickApprovalDialogProps = {
  open: boolean;
  mode: "approve" | "reject";
  requestTitle: string;
  isSubmitting: boolean;
  error: unknown;
  onCancel: () => void;
  onConfirmApprove: () => void;
  onConfirmReject: (reason: string) => void;
};

export function QuickApprovalDialog({
  open,
  mode,
  requestTitle,
  isSubmitting,
  error,
  onCancel,
  onConfirmApprove,
  onConfirmReject,
}: QuickApprovalDialogProps) {
  const [reason, setReason] = useState("");

  const trimmedReason = reason.trim();
  const validationMessage = mode !== "reject"
    ? null
    : !trimmedReason
      ? "Reason is required."
      : trimmedReason.length < 5
        ? "Reason must be at least 5 characters."
        : trimmedReason.length > 1000
          ? "Reason cannot exceed 1000 characters."
          : null;

  function handleConfirm() {
    if (mode === "approve") {
      onConfirmApprove();
      return;
    }

    if (validationMessage) {
      return;
    }

    onConfirmReject(trimmedReason);
  }

  function handleClose() {
    setReason("");
    onCancel();
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>{mode === "approve" ? "Approve request" : "Reject request"}</DialogTitle>

      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Alert severity="info">{requestTitle}</Alert>

          {mode === "reject" && (
            <TextField
              label="Reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              multiline
              minRows={3}
              fullWidth
              error={Boolean(validationMessage)}
              helperText={validationMessage ?? `${reason.trim().length}/1000`}
            />
          )}

          {Boolean(error) && <Alert severity="error">{toApiError(error).message}</Alert>}
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color={mode === "approve" ? "success" : "error"}
          onClick={handleConfirm}
          disabled={isSubmitting || (mode === "reject" && Boolean(validationMessage))}
        >
          {mode === "approve" ? "Approve" : "Reject"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
