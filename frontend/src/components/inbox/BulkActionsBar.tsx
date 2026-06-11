import { Alert, Button, Stack } from '@mui/material';

interface Props {
  count: number;
  onClear: () => void;
  onMarkResolved: () => void;
  onClose: () => void;
}

export function BulkActionsBar({ count, onClear, onMarkResolved, onClose }: Props) {
  if (count === 0) return null;
  return (
    <Alert
      severity="info"
      action={
        <Stack direction="row" spacing={1}>
          <Button color="success" onClick={onMarkResolved} size="small">Mark resolved</Button>
          <Button color="primary" onClick={onClose}        size="small">Close</Button>
          <Button onClick={onClear}                         size="small">Clear</Button>
        </Stack>
      }
      sx={{ mb: 2 }}
    >
      {count} selected
    </Alert>
  );
}
