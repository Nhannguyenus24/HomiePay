import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Typography } from '@mui/material';
import { groupService } from '../services/api';
import SettlementFlow from './SettlementFlow';

const SettlementPage = () => {
  const { groupId } = useParams();
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!groupId) return;
      setLoading(true);
      try {
        const response = await groupService.getMembers(groupId);
        setMembers(response.data || []);
      } catch {
        setMembers([]);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [groupId]);

  if (!groupId) {
    return <Alert severity="error">Missing group id.</Alert>;
  }

  if (loading) {
    return <Typography variant="body1">Loading settlement page...</Typography>;
  }

  return <SettlementFlow groupId={groupId} members={members} />;
};

export default SettlementPage;