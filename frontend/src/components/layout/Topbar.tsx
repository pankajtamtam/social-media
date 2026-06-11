import { useState } from 'react';
import { AppBar, Avatar, Box, IconButton, Menu, MenuItem, Toolbar, Tooltip, Typography } from '@mui/material';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import { useNavigate } from 'react-router-dom';
import { useAuthStore, useThemeStore } from '@/store';
import { NotificationsPopover } from './NotificationsPopover';
import { DRAWER_WIDTH } from './Sidebar';

export function Topbar() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { mode, toggle } = useThemeStore();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const nav = useNavigate();

  const initials = user ? `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}` : '?';

  return (
    <AppBar position="fixed" color="inherit" sx={{ width: `calc(100% - ${DRAWER_WIDTH}px)`, ml: `${DRAWER_WIDTH}px` }}>
      <Toolbar>
        <Box sx={{ flexGrow: 1 }} />
        <Tooltip title={mode === 'light' ? 'Switch to dark' : 'Switch to light'}>
          <IconButton onClick={toggle} color="inherit">
            {mode === 'light' ? <DarkModeIcon /> : <LightModeIcon />}
          </IconButton>
        </Tooltip>
        <NotificationsPopover />
        <Tooltip title={user?.email ?? ''}>
          <IconButton onClick={(e) => setAnchor(e.currentTarget)} sx={{ ml: 1 }}>
            <Avatar src={user?.avatarUrl ?? undefined} sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>{initials}</Avatar>
          </IconButton>
        </Tooltip>
        <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
          <MenuItem disabled>
            <Box>
              <Typography variant="body2" fontWeight={600}>{user?.firstName} {user?.lastName}</Typography>
              <Typography variant="caption" color="text.secondary">{user?.roles.join(', ')}</Typography>
            </Box>
          </MenuItem>
          <MenuItem onClick={() => { setAnchor(null); nav('/profile'); }}>Profile</MenuItem>
          <MenuItem onClick={async () => { setAnchor(null); await logout(); nav('/login'); }}>Logout</MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
