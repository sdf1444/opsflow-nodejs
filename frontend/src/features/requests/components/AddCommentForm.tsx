import SendIcon from "@mui/icons-material/Send";
import { Button, Paper, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";

type AddCommentFormProps = {
  isSubmitting: boolean;
  onSubmit: (content: string) => Promise<boolean>;
};

export function AddCommentForm({ isSubmitting, onSubmit }: AddCommentFormProps) {
  const [content, setContent] = useState("");
  const [touched, setTouched] = useState(false);

  const trimmed = content.trim();

  const validationMessage = !touched
    ? null
    : trimmed.length < 2
      ? "Comment must be at least 2 characters."
      : trimmed.length > 1000
        ? "Comment cannot exceed 1000 characters."
        : null;

  const canSubmit = trimmed.length >= 2 && trimmed.length <= 1000 && !isSubmitting;

  async function handleSubmit() {
    setTouched(true);
    if (!canSubmit) {
      return;
    }

    if (await onSubmit(trimmed)) {
      setContent("");
      setTouched(false);
    }
  }

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack
        component="form"
        spacing={1.5}
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        <Typography variant="h6">Add Comment</Typography>

        <TextField
          label="Comment"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          onBlur={() => setTouched(true)}
          multiline
          minRows={3}
          fullWidth
          disabled={isSubmitting}
          error={Boolean(validationMessage)}
          helperText={validationMessage ?? `${trimmed.length}/1000`}
        />

        <Stack direction="row" justifyContent="flex-end">
          <Button type="submit" variant="contained" startIcon={<SendIcon />} disabled={!canSubmit}>
            {isSubmitting ? "Posting..." : "Post comment"}
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
}
