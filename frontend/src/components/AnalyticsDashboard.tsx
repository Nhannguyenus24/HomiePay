import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, Grid, CircularProgress } from '@mui/material';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { groupService } from '../services/api';

interface AnalyticsData {
  by_category: Record<string, number>;
  by_member: Record<string, number>;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

const AnalyticsDashboard: React.FC<{ groupId: string }> = ({ groupId }) => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    groupService.getAnalytics(groupId)
      .then(res => {
        setData(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [groupId]);

  if (loading) return <CircularProgress />;
  if (!data) return <Typography>No data available for analytics.</Typography>;

  const categoryData = Object.entries(data.by_category).map(([name, value]) => ({ name, value }));
  const memberData = Object.entries(data.by_member).map(([name, value]) => ({ name, value }));

  return (
    <Box sx={{ mt: 4 }}>
      <Typography variant="h5" sx={{ fontWeight: 800, mb: 3 }}>Spending Analytics</Typography>
      
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, border: '2px solid #000', boxShadow: '4px 4px 0px #000', height: 400 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>By Category</Typography>
            <ResponsiveContainer width="100%" height="90%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {categoryData.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => value.toLocaleString() + ' VND'} />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, border: '2px solid #000', boxShadow: '4px 4px 0px #000', height: 400 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>By Member</Typography>
            <ResponsiveContainer width="100%" height="90%">
              <BarChart data={memberData}>
                <XAxis dataKey="name" />
                <YAxis tickFormatter={(value) => `${value / 1000}k`} />
                <Tooltip formatter={(value: number) => value.toLocaleString() + ' VND'} />
                <Legend />
                <Bar dataKey="value" fill="#8884d8" name="Spent Amount" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default AnalyticsDashboard;
