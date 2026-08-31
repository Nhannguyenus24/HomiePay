import { useEffect, useState, useCallback, lazy, Suspense } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Typography, Box, Button, Paper, List, ListItem, ListItemText, Stack, Divider, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, CircularProgress } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { groupService } from '../services/api';
import Payments from './Payments';
import AddExpenseForm from './AddExpenseForm';
import ActivityHistory from './ActivityHistory';
// Lazy: recharts (~hundreds of KB) only loads when analytics is opened.
const AnalyticsDashboard = lazy(() => import('./AnalyticsDashboard'));
import ReminderSettings from './ReminderSettings';
import DownloadIcon from '@mui/icons-material/Download';
import BarChartIcon from '@mui/icons-material/BarChart';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';

const GroupDetail = () => {
  const { groupId } = useParams();
  const [members, setMembers] = useState<any[]>([]);
  const [group, setGroup] = useState<any | null>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showReminders, setShowReminders] = useState(false);
  const [editingExpense, setEditingExpense] = useState<any | null>(null);
  const [showVirtualMemberDialog, setShowVirtualMemberDialog] = useState(false);
  const [virtualMemberData, setVirtualMemberData] = useState({ full_name: '', nickname: '' });

  const loadData = useCallback(() => {
    if (!groupId) return;
    groupService.getMembers(groupId).then(res => setMembers(res.data)).catch(()=>{});
    groupService.getExpenses(groupId).then(res => setExpenses(res.data)).catch(()=>{});
    setGroup({ id: groupId, name: `Group ${groupId}` });
  }, [groupId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRemoveMember = async (userId: number) => {
    if (!window.confirm('Bạn có chắc muốn xóa thành viên này khỏi nhóm?')) return;
    try {
      await groupService.removeMember(groupId!, userId);
      loadData();
    } catch (err: any) {
      if (err.response && err.response.status === 409) {
        alert('Không thể xóa: Thành viên này đang tham gia vào các khoản chi chưa quyết toán trong nhóm.');
      } else {
        alert('Có lỗi xảy ra khi xóa thành viên.');
      }
    }
  };

  const handleDeleteExpense = async (expenseId: number) => {
    try {
      await groupService.deleteExpense(groupId!, expenseId);
      loadData();
    } catch (err) {
      alert('Có lỗi xảy ra khi xóa khoản chi.');
    }
  };

  const handleAddVirtualMember = async () => {
    if (!virtualMemberData.full_name || !virtualMemberData.nickname) {
      alert('Vui lòng nhập đầy đủ tên và biệt danh.');
      return;
    }
    try {
      await groupService.addVirtualMember(groupId!, virtualMemberData);
      setVirtualMemberData({ full_name: '', nickname: '' });
      setShowVirtualMemberDialog(false);
      loadData();
    } catch (err) {
      alert('Có lỗi xảy ra khi thêm thành viên ảo.');
    }
  };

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
          <Button 
            variant="contained" 
            color="warning" 
            startIcon={<NotificationsActiveIcon />}
            onClick={() => setShowReminders(!showReminders)}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            {showReminders ? 'Hide Reminders' : 'Reminders'}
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
          <ActivityHistory 
            expenses={expenses} 
            members={members} 
            onEditExpense={setEditingExpense}
            onDeleteExpense={handleDeleteExpense}
          />
        </Box>

        <Box>
          <Paper sx={{ p: 3, mb: 4, border: '2px solid #000', boxShadow: '4px 4px 0px #000' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>Members</Typography>
              <Button size="small" variant="outlined" onClick={() => setShowVirtualMemberDialog(true)}>
                + Ảo
              </Button>
            </Box>
            <List>
              {members.map(m => (
                <ListItem 
                  key={m.id} 
                  sx={{ borderBottom: '1px solid #eee' }}
                  secondaryAction={
                    <IconButton edge="end" aria-label="delete" onClick={() => handleRemoveMember(m.id)} color="error">
                      <DeleteIcon />
                    </IconButton>
                  }
                >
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

      {showAnalytics && (
        <Suspense fallback={<Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>}>
          <AnalyticsDashboard groupId={groupId!} />
        </Suspense>
      )}
      {showReminders && <ReminderSettings groupId={groupId!} />}

      <Dialog open={!!editingExpense} onClose={() => setEditingExpense(null)} maxWidth="md" fullWidth>
        {editingExpense && (
          <AddExpenseForm 
            groupId={groupId!} 
            members={members} 
            onExpenseAdded={() => {
              setEditingExpense(null);
              loadData();
            }} 
            initialData={editingExpense}
            onCancel={() => setEditingExpense(null)}
          />
        )}
      </Dialog>

      <Dialog open={showVirtualMemberDialog} onClose={() => setShowVirtualMemberDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Thêm thành viên ảo</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField 
              label="Họ và tên" 
              value={virtualMemberData.full_name} 
              onChange={e => setVirtualMemberData({...virtualMemberData, full_name: e.target.value})}
              fullWidth 
            />
            <TextField 
              label="Biệt danh" 
              value={virtualMemberData.nickname} 
              onChange={e => setVirtualMemberData({...virtualMemberData, nickname: e.target.value})}
              fullWidth 
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowVirtualMemberDialog(false)}>Hủy</Button>
          <Button onClick={handleAddVirtualMember} variant="contained" color="primary">Thêm</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default GroupDetail;
