import AddIcon from "@mui/icons-material/Add";
import { Alert, Box, Button, Paper, Snackbar, Stack, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { RequestFilters } from "./components/RequestFilters";
import { RequestListSkeleton } from "./components/RequestListSkeleton";
import { RequestsTable } from "./components/RequestsTable";
import { useRequests } from "./requestHooks";
import { useRequestListState } from "./useRequestListState";

const requestNavigationStateSchema = z.object({
  flashMessage: z.string().optional(),
});

export default function RequestsPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    searchInput, status, category, params, setSearchInput, setPage,
    handleStatusChange, handleCategoryChange, handlePageSizeChange, handleSortChange, clearFilters,
  } = useRequestListState();
  const [flashMessage, setFlashMessage] = useState<string | null>(null);

  useEffect(() => {
    const parsedState = requestNavigationStateSchema.safeParse(location.state);
    const message = parsedState.success ? parsedState.data.flashMessage : undefined;

    if (message) {
      setFlashMessage(message);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const { data, isLoading, isFetching, isError, refetch } = useRequests(params);

  if (isLoading) {
    return (
      <Stack spacing={3}>
        <PageHeading onCreate={() => navigate("/requests/new")} />

        <RequestListSkeleton />
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <PageHeading onCreate={() => navigate("/requests/new")} />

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

      {isError && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => refetch()}>
              Retry
            </Button>
          }
        >
          Unable to load requests.
        </Alert>
      )}

      {!isError && data && data.items.length === 0 && (
        <Paper variant="outlined" sx={{ p: 6, textAlign: "center" }}>
          <Typography variant="h6">No requests found</Typography>

          <Typography color="text.secondary" sx={{ mt: 1 }}>
            {searchInput || status || category
              ? "Try changing or clearing your filters."
              : "Create your first request to get started."}
          </Typography>

          {!searchInput && !status && !category && (
            <Button variant="contained" startIcon={<AddIcon />} sx={{ mt: 3 }} onClick={() => navigate("/requests/new")}>
              Create request
            </Button>
          )}
        </Paper>
      )}

      {!isError && data && data.items.length > 0 && (
        <RequestsTable
          requests={data.items}
          page={data.page}
          pageSize={data.pageSize}
          totalCount={data.totalCount}
          sortBy={params.sortBy}
          sortDirection={params.sortDirection}
          isFetching={isFetching}
          onPageChange={setPage}
          onPageSizeChange={handlePageSizeChange}
          onSortChange={handleSortChange}
        />
      )}

      <Snackbar
        open={Boolean(flashMessage)}
        autoHideDuration={4000}
        onClose={() => setFlashMessage(null)}
        message={flashMessage ?? undefined}
      />
    </Stack>
  );
}

type PageHeadingProps = {
  onCreate: () => void;
};

function PageHeading({ onCreate }: PageHeadingProps) {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: {
          xs: "flex-start",
          sm: "center",
        },
        flexDirection: {
          xs: "column",
          sm: "row",
        },
        gap: 2,
      }}
    >
      <Box>
        <Typography variant="h4">Requests</Typography>

        <Typography color="text.secondary">Create and track workflow requests.</Typography>
      </Box>

      <Button variant="contained" startIcon={<AddIcon />} onClick={onCreate}>
        New request
      </Button>
    </Box>
  );
}