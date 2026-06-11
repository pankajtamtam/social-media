import { useState } from 'react';
import { Badge, IconButton, Popover, List, ListItemButton, ListItemText, Box, Typography, Button, Divider, Stack } from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import { useMarkAllRead, useMarkRead, useNotifications } from '@/hooks';
import { fmtRelative } from '@/utils/format';

export function NotificationsPopover() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const { data } = useNotifications();
  const markRead = useMarkRead();
  const markAllRead = useMarkAllRead();
  const unreadCount = data?.unreadCount ?? 0;

  return (
    <>
      <IconButton color="inherit" onClick={(e) => setAnchor(e.currentTarget)}>
        <Badge color="error" badgeContent={unreadCount} max={99}>
          <NotificationsIcon />
        </Badge>
      </IconButton>
      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 360, maxHeight: 480 } } }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2, py: 1.5 }}>
          <Typography variant="h6">Notifications</Typography>
          <Button size="small" onClick={() => markAllRead.mutate()} disabled={!unreadCount}>Mark all read</Button>
        </Stack>
        <Divider />
        {data?.data.length === 0 ? (
          <Box sx={{ p: 3, textAlign: 'center', color: 'text.secondary' }}>
            <Typography variant="body2">No notifications</Typography>
          </Box>
        ) : (
          <List dense disablePadding>
            {data?.data.map((n) => (
              <ListItemButton
                key={n.id}
                divider
                onClick={() => !n.readAt && markRead.mutate(n.id)}
                sx={{ bgcolor: n.readAt ? 'transparent' : 'action.hover' }}
              >
                <ListItemText
                  primary={n.title}
                  secondary={`${n.body ?? n.type} · ${fmtRelative(n.createdAt)}`}
                  primaryTypographyProps={{ fontWeight: n.readAt ? 400 : 600 }}
                  secondaryTypographyProps={{ noWrap: true }}
                />
              </ListItemButton>
            ))}
          </List>
        )}
      </Popover>
    </>
  );
}
