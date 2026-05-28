import { Typography, Box, Paper } from '@mui/material';

const Dashboard = () => {
  return (
    <Box>
      <Typography variant="h3" gutterBottom>Dashboard</Typography>
      
      <Box sx={{ display: 'grid', gap: 4, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
        <Paper sx={{ p: 4, bgcolor: '#e0f7fa' }}>
          <Typography variant="h6">Total You Owe</Typography>
          <Typography variant="h2" sx={{ color: '#d32f2f' }}>0 VND</Typography>
        </Paper>
        <Paper sx={{ p: 4, bgcolor: '#f1f8e9' }}>
          <Typography variant="h6">Total You Are Owed</Typography>
          <Typography variant="h2" sx={{ color: '#388e3c' }}>0 VND</Typography>
        </Paper>
      </Box>

      <Typography variant="h4" sx={{ mt: 6, mb: 2 }}>Recent Activity</Typography>
      <Paper sx={{ p: 4 }}>
        <Typography variant="body1" color="text.secondary">No recent activity found.</Typography>
      </Paper>
    </Box>
  );
};

export default Dashboard;
