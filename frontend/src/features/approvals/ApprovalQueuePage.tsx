import { Alert, Box, Button, Paper, Stack, Typography } from "@mui/material";
import { useState } from "react";
import { RequestFilters } from "../requests/components/RequestFilters";
import { useRequestListState } from "../requests/useRequestListState";
import { ApprovalQueueStats } from "./components/ApprovalQueueStats";
import { ApprovalQueueTable } from "./components/ApprovalQueueTable";
import { QuickApprovalDialog } from "./components/QuickApprovalDialog";
import { useApprovalQueue, useApproveFromQueue, useRejectFromQueue } from "./approvalHooks";
import type { ApprovalQueueItem } from "./approvalTypes";

export default function ApprovalQueuePage() {
  const {
    searchInput, status, category, params, setSearchInput, setPage,
    handleStatusChange, handleCategoryChange, handlePageSizeChange, handleSortChange, clearFilters,
  } = useRequestListState("Submitted");

  const [dialogState, setDialogState] = useState<{
    open: boolean;
    mode: "approve" | "reject";
    request: ApprovalQueueItem | null;
  }>({
    open: false,
    mode: "approve",
    request: null,
  });

  const queueQuery = useApprovalQueue(params);
  const approveMutation = useApproveFromQueue();
  const rejectMutation = useRejectFromQueue();

  const actingRequestId =
    approveMutation.isPending && typeof approveMutation.variables === "string"
      ? approveMutation.variables
      : rejectMutation.isPending && rejectMutation.variables
        ? rejectMutation.variables.requestId
        : null;

  function openDialog(mode: "approve" | "reject", request: ApprovalQueueItem) {
    setDialogState({
      open: true,
      mode,
      request,
    });
  }

  function closeDialog() {
    setDialogState({ open: false, mode: "approve", request: null });
  }

  function handleConfirmApprove() {
    if (!dialogState.request) {
      return;
    }

    approveMutation.mutate(dialogState.request.id, {
      onSuccess: closeDialog,
    });
  }

  function handleConfirmReject(reason: string) {
    if (!dialogState.request) {
      return;
    }

    rejectMutation.mutate(
      { requestId: dialogState.request.id, reason },
      { onSuccess: closeDialog },
    );
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Approval Queue</Typography>
        <Typography color="text.secondary">Pending approvals assigned to you.</Typography>
      </Box>

      {queueQuery.data && <ApprovalQueueStats summary={queueQuery.data.summary} />}

      <Paper variant="outlined" sx={{ p: 2 }}>
        <RequestFilters
          search={searchInput}
          status={status}
          category={category}
          onSearchChange={setSearchInput}
          onStatusChange={handleStatusChange}
          onCategoryChange={handleCategoryChange}
          onClear={clearFilters}
        />
      </Paper>

      {queueQuery.isError && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => queueQuery.refetch()}>
              Retry
            </Button>
          }
        >
          Unable to load approval queue.
        </Alert>
      )}

      {queueQuery.isLoading && (
        <Paper variant="outlined" sx={{ p: 4 }}>
          <Typography color="text.secondary">Loading approvals...</Typography>
        </Paper>
      )}

      {!queueQuery.isLoading && !queueQuery.isError && queueQuery.data && queueQuery.data.items.length === 0 && (
        <Paper variant="outlined" sx={{ p: 6, textAlign: "center" }}>
          <Typography variant="h6">You're all caught up.</Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            No requests currently require review.
          </Typography>
        </Paper>
      )}

      {!queueQuery.isLoading && !queueQuery.isError && queueQuery.data && queueQuery.data.items.length > 0 && (
        <ApprovalQueueTable
          items={queueQuery.data.items}
          page={queueQuery.data.page}
          pageSize={queueQuery.data.pageSize}
          totalCount={queueQuery.data.totalCount}
          sortBy={params.sortBy}
          sortDirection={params.sortDirection}
          isFetching={queueQuery.isFetching}
          actingRequestId={actingRequestId}
          onPageChange={setPage}
          onPageSizeChange={handlePageSizeChange}
          onSortChange={handleSortChange}
          onApprove={(request) => openDialog("approve", request)}
          onReject={(request) => openDialog("reject", request)}
        />
      )}

      <QuickApprovalDialog
        key={`${dialogState.request?.id ?? "closed"}-${dialogState.mode}`}
        open={dialogState.open}
        mode={dialogState.mode}
        requestTitle={dialogState.request?.title ?? ""}
        isSubmitting={approveMutation.isPending || rejectMutation.isPending}
        error={approveMutation.error ?? rejectMutation.error}
        onCancel={closeDialog}
        onConfirmApprove={handleConfirmApprove}
        onConfirmReject={handleConfirmReject}
      />
    </Stack>
  );
}
