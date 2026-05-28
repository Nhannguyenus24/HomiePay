import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Typography, Box, Button, Paper, List, ListItem, ListItemText, Stack, Divider } from '@mui/material';
import { groupService } from '../services/api';
import Payments from './Payments';
import AddExpenseForm from './AddExpenseForm';
import ActivityHistory from './ActivityHistory';
import AnalyticsDashboard from './AnalyticsDashboard';
import DownloadIcon from '@mui/icons-material/Download';
import BarChartIcon from '@mui/icons-material/BarChart';

const GroupDetail = () => {
  const { groupId } = useParams();
  const [members, setMembers] = useState<any[]>([]);
  const [group, setGroup] = useState<any | null>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [showAnalytics, setShowAnalytics] = useState(false);

  const loadData = useCallback(() => {
    if (!groupId) return;
    groupService.getMembers(groupId).then(res => setMembers(res.data)).catch(()=>{});
    groupService.getExpenses(groupId).then(res => setExpenses(res.data)).catch(()=>{});
    setGroup({ id: groupId, name: `Group ${groupId}` });
  }, [groupId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 2,
          mb: 3,
        }}
      >
        <Typography variant="h4" sx={{ fontSize: { xs: '1.7rem', sm: '2.25rem' }, fontWeight: 900 }}>{group?.name}</Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ width: { xs: '100%', sm: 'auto' } }}>
          <Button 
            variant="contained" 
            color="info" 
            startIcon={<BarChartIcon />}
            onClick={() => setShowAnalytics(!showAnalytics)}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            {showAnalytics ? 'Hide Analytics' : 'Analytics'}
          </Button>
          <Button 
            component="a" 
            href={groupService.exportExpenses(groupId!)} 
            variant="outlined" 
            startIcon={<DownloadIcon />}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Export CSV
          </Button>
          <Button component={Link} to={`/groups/${groupId}/rankings`} variant="contained" color="secondary" sx={{ width: { xs: '100%', sm: 'auto' } }}>
            🏆 Rankings
          </Button>
          <Button component={Link} to={`/groups/${groupId}/settlement`} variant="contained" sx={{ width: { xs: '100%', sm: 'auto' } }}>
            Settlement Flow
          </Button>
          <Button component={Link} to="/groups" variant="outlined" sx={{ width: { xs: '100%', sm: 'auto' } }}>Back to groups</Button>
        </Stack>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.5fr 1fr' }, gap: 4 }}>
        <Box>
          <AddExpenseForm groupId={groupId!} members={members} onExpenseAdded={loadData} />
          <ActivityHistory expenses={expenses} members={members} />
        </Box>

        <Box>
          <Paper sx={{ p: 3, mb: 4, border: '2px solid #000', boxShadow: '4px 4px 0px #000' }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Members</Typography>
            <List>
              {members.map(m => (
                <ListItem key={m.id} sx={{ borderBottom: '1px solid #eee' }}>
                  <ListItemText 
                    primary={<Typography sx={{ fontWeight: 700 }}>{m.nickname || m.full_name}</Typography>} 
                    secondary={m.email || m.phone_number} 
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
          
          <Divider sx={{ mb: 4, borderBottomWidth: 2, borderColor: '#000' }} />
          
          <Payments groupId={groupId!} members={members} />
        </Box>
      </Box>

      {showAnalytics && <AnalyticsDashboard groupId={groupId!} />}
    </Box>
  );
};

export default GroupDetail;
