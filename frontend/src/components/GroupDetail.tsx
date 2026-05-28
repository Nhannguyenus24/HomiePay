import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Typography, Box, Button, Paper, List, ListItem, ListItemText, Stack } from '@mui/material';
import { groupService } from '../services/api';
import Payments from './Payments';

const GroupDetail = () => {
  const { groupId } = useParams();
  const [members, setMembers] = useState<any[]>([]);
  const [group, setGroup] = useState<any | null>(null);

  useEffect(() => {
    if (!groupId) return;
    groupService.getMembers(groupId).then(res => setMembers(res.data)).catch(()=>{});
    // Minimal group info from groups list isn't fetched; set a simple title
    setGroup({ id: groupId, name: `Group ${groupId}` });
  }, [groupId]);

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
        <Typography variant="h4" sx={{ fontSize: { xs: '1.7rem', sm: '2.25rem' } }}>{group?.name}</Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ width: { xs: '100%', sm: 'auto' } }}>
          <Button component={Link} to={`/groups/${groupId}/settlement`} variant="contained" sx={{ width: { xs: '100%', sm: 'auto' } }}>
            Settlement Flow
          </Button>
          <Button component={Link} to="/groups" variant="outlined" sx={{ width: { xs: '100%', sm: 'auto' } }}>Back to groups</Button>
        </Stack>
      </Box>

      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6">Members</Typography>
        <List>
          {members.map(m => (
            <ListItem key={m.id}><ListItemText primary={m.nickname || m.full_name} secondary={m.email || m.phone_number} /></ListItem>
          ))}
        </List>
      </Paper>

      <Payments groupId={groupId!} members={members} />
    </Box>
  );
};

export default GroupDetail;
