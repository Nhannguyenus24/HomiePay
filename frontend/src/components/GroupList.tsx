import { useEffect, useState } from 'react';
import { Typography, Card, CardContent, Button, Box } from '@mui/material';
import { groupService } from '../services/api';
import { Link } from 'react-router-dom';

const GroupList = () => {
  const [groups, setGroups] = useState<any[]>([]);

  useEffect(() => {
    groupService.getGroups().then((res) => setGroups(res.data));
  }, []);

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 2,
          mb: 4,
        }}
      >
        <Typography variant="h3" sx={{ fontSize: { xs: '2rem', sm: '3rem' } }}>My Groups</Typography>
        <Button variant="contained" component={Link} to="/groups/new" sx={{ width: { xs: '100%', sm: 'auto' } }}>
          + Create New Group
        </Button>
      </Box>

      <Box sx={{ display: 'grid', gap: 4, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
        {groups.map((group) => (
          <Card key={group.id}>
            <CardContent>
              <Typography variant="h5" gutterBottom sx={{ fontWeight: 800 }}>
                {group.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Created at: {new Date(group.created_at).toLocaleDateString()}
              </Typography>
              <Button
                fullWidth
                sx={{ mt: 2 }}
                component={Link}
                to={`/groups/${group.id}`}
              >
                View Group
              </Button>
            </CardContent>
          </Card>
        ))}
      </Box>
    </Box>
  );
};

export default GroupList;
