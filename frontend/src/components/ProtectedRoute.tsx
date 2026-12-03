import { Navigate } from "react-router-dom";
import type { PropsWithChildren } from "react";
import { Alert, Button } from "@mui/material";
import { useAuth } from "../features/auth/useAuth";
import LoadingSpinner from "./ui/LoadingSpinner";

export default function ProtectedRoute({ children }: PropsWithChildren) {
  const { isAuthenticated, isLoading, sessionError, retrySession } = useAuth();

  if (isLoading) {
    return <LoadingSpinner fullPage />;
  }

  if (sessionError) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={retrySession}>
            Retry
          </Button>
        }
        sx={{ m: 3 }}
      >
        {sessionError}
      </Alert>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
