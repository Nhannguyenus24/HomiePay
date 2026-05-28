import { useEffect, useState } from 'react';
import { Typography, Box, Paper } from '@mui/material';
import { userService } from '../services/api';

const Dashboard = () => {
  const [data, setData] = useState({ total_owe: 0, total_owed: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Assuming user ID 1 for now as we don't have auth yet
    userService.getGlobalSettlement(1)
      .then(res => {
        setData(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <Box>
      <Typography variant="h3" gutterBottom sx={{ fontWeight: 900 }}>Dashboard</Typography>
      
      <Box sx={{ display: 'grid', gap: 4, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
        <Paper sx={{ p: 4, bgcolor: '#ffebee', border: '2px solid #000', boxShadow: '6px 6px 0px #000' }}>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>Bạn cần trả tổng cộng</Typography>
          <Typography variant="h2" sx={{ color: '#d32f2f', fontWeight: 900 }}>
            {loading ? '...' : `${data.total_owe.toLocaleString()} VND`}
          </Typography>
        </Paper>
        <Paper sx={{ p: 4, bgcolor: '#e8f5e9', border: '2px solid #000', boxShadow: '6px 6px 0px #000' }}>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>Bạn sẽ nhận lại tổng cộng</Typography>
          <Typography variant="h2" sx={{ color: '#388e3c', fontWeight: 900 }}>
            {loading ? '...' : `${data.total_owed.toLocaleString()} VND`}
          </Typography>
        </Paper>
      </Box>

      <Typography variant="h4" sx={{ mt: 6, mb: 2, fontWeight: 800 }}>Hoạt động gần đây</Typography>
      <Paper sx={{ p: 4, border: '2px solid #000', boxShadow: '4px 4px 0px #000' }}>
        <Typography variant="body1" color="text.secondary">
          Tính năng đang được phát triển. Vui lòng kiểm tra chi tiết trong từng nhóm.
        </Typography>
      </Paper>
    </Box>
  );
};

export default Dashboard;
