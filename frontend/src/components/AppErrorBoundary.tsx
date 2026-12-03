import { Component, type PropsWithChildren } from "react";
import { Box, Button, Stack, Typography } from "@mui/material";

type State = {
  hasError: boolean;
};

export default class AppErrorBoundary extends Component<PropsWithChildren, State> {
  state: State = {
    hasError: false,
  };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <Box
          component="main"
          role="alert"
          sx={{ minHeight: "100vh", display: "grid", placeItems: "center", p: 3 }}
        >
          <Stack spacing={2} alignItems="center">
            <Typography variant="h5">Something went wrong</Typography>
            <Typography color="text.secondary">
              Reload OpsFlow to continue. If the problem persists, try again later.
            </Typography>
            <Button variant="contained" onClick={() => window.location.reload()}>
              Reload application
            </Button>
          </Stack>
        </Box>
      );
    }

    return this.props.children;
  }
}
