import { Box, Drawer, List, ListItemButton, ListItemIcon, ListItemText, Toolbar, Typography } from '@mui/material';
import { NavLink } from 'react-router-dom';
import DashboardIcon from '@mui/icons-material/Dashboard';
import InboxIcon from '@mui/icons-material/Inbox';
import InsightsIcon from '@mui/icons-material/Insights';
import PeopleIcon from '@mui/icons-material/People';
import SecurityIcon from '@mui/icons-material/Security';
import StyleIcon from '@mui/icons-material/Style';
import SettingsIcon from '@mui/icons-material/Settings';
import { useAuthStore } from '@/store';

export const DRAWER_WIDTH = 240;

interface NavItem { to: string; label: string; icon: React.ReactNode; perm?: string }

const ITEMS: NavItem[] = [
  { to: '/',          label: 'Dashboard',  icon: <DashboardIcon />,  perm: 'dashboard:read' },
  { to: '/inbox',     label: 'Inbox',      icon: <InboxIcon />,      perm: 'case:read' },
  { to: '/analytics', label: 'Analytics',  icon: <InsightsIcon />,   perm: 'analytics:read' },
  { to: '/users',     label: 'Users',      icon: <PeopleIcon />,     perm: 'user:read' },
  { to: '/roles',     label: 'Roles',      icon: <SecurityIcon />,   perm: 'role:read' },
  { to: '/templates', label: 'Templates',  icon: <StyleIcon />,      perm: 'template:read' },
  { to: '/settings',  label: 'Settings',   icon: <SettingsIcon />,   perm: 'settings:read' },
];

export function Sidebar() {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const visible = ITEMS.filter((i) => !i.perm || hasPermission(i.perm));

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: {
          width: DRAWER_WIDTH,
          boxSizing: 'border-box',
          borderRight: '1px solid',
          borderColor: 'divider',
        },
      }}
    >
      <Toolbar sx={{ px: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: 'primary.main' }} />
          <Typography variant="h5" sx={{ fontWeight: 700 }}>ORM</Typography>
        </Box>
      </Toolbar>
      <List sx={{ p: 1 }}>
        {visible.map((item) => (
          <ListItemButton
            key={item.to}
            component={NavLink}
            to={item.to}
            end={item.to === '/'}
            sx={{
              borderRadius: 1.5,
              mb: 0.5,
              '&.active': { bgcolor: 'action.selected', color: 'primary.main', '& .MuiListItemIcon-root': { color: 'primary.main' } },
            }}
          >
            <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: 500 }} />
          </ListItemButton>
        ))}
      </List>
    </Drawer>
  );
}
