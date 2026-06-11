import { Box, Toolbar } from '@mui/material';
import { Outlet } from 'react-router-dom';
import { Sidebar, DRAWER_WIDTH } from './Sidebar';
import { Topbar } from './Topbar';

export function AppLayout() {
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Sidebar />
      <Topbar />
      <Box component="main" sx={{ flexGrow: 1, ml: `${DRAWER_WIDTH}px`, p: 3 }}>
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}
