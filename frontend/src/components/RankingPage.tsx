import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Box, 
  Typography, 
  Paper, 
  Avatar, 
  Grid, 
  LinearProgress, 
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Divider,
  Chip
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import SpeedIcon from '@mui/icons-material/Speed';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import { groupService } from '../services/api';

interface User {
  id: number;
  full_name: string;
  nickname: string;
  reputation_score: number;
  total_lent: number;
  payment_speed: number;
  reminders_sent: number;
}

interface RankingData {
  most_lent: User | null;
  fastest_settler: User | null;
  most_reminded: User | null;
  all_rankings: User[];
}

const RankingPage: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<RankingData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (groupId) {
      groupService.getRankings(groupId)
        .then(res => {
          setData(res.data);
          setLoading(false);
        })
        .catch(err => {
          console.error(err);
          setLoading(false);
        });
    }
  }, [groupId]);

  if (loading) return <LinearProgress />;
  if (!data) return <Typography>No ranking data available.</Typography>;

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto', p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton onClick={() => navigate(-1)} sx={{ mr: 1 }}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>Bảng Vàng Danh Hiệu</Typography>
      </Box>

      {/* Badges Section */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid size={12}>
          <Paper sx={{ p: 2, display: 'flex', alignItems: 'center', bgcolor: '#fff9c4' }}>
            <EmojiEventsIcon sx={{ fontSize: 40, color: '#fbc02d', mr: 2 }} />
            <Box>
              <Typography variant="subtitle2" color="textSecondary">🥇 ĐẠI THẦN ĐẠI GIA (Ứng tiền nhiều nhất)</Typography>
              <Typography variant="h6">
                {data.most_lent ? `@${data.most_lent.nickname}` : 'N/A'} - {(data.most_lent?.total_lent || 0).toLocaleString()} VND
              </Typography>
              <Chip label="Huy hiệu Vàng 🌟" size="small" sx={{ mt: 0.5, bgcolor: '#fbc02d', color: '#fff' }} />
            </Box>
          </Paper>
        </Grid>

        <Grid size={12}>
          <Paper sx={{ p: 2, display: 'flex', alignItems: 'center', bgcolor: '#e1f5fe' }}>
            <SpeedIcon sx={{ fontSize: 40, color: '#0288d1', mr: 2 }} />
            <Box>
              <Typography variant="subtitle2" color="textSecondary">⚡ CHIẾN THẦN TỐC ĐỘ (Trả nợ nhanh nhất)</Typography>
              <Typography variant="h6">
                {data.fastest_settler ? `@${data.fastest_settler.nickname}` : 'N/A'} - {data.fastest_settler?.payment_speed.toFixed(1)} giờ
              </Typography>
              <Chip label="Huy hiệu Sấm Sét ⚡" size="small" sx={{ mt: 0.5, bgcolor: '#0288d1', color: '#fff' }} />
            </Box>
          </Paper>
        </Grid>

        <Grid size={12}>
          <Paper sx={{ p: 2, display: 'flex', alignItems: 'center', bgcolor: '#fce4ec' }}>
            <NotificationsActiveIcon sx={{ fontSize: 40, color: '#d81b60', mr: 2 }} />
            <Box>
              <Typography variant="subtitle2" color="textSecondary">🐢 CHÚA TỂ DÙNG DẰNG (Nhắc nợ nhiều nhất)</Typography>
              <Typography variant="h6">
                {data.most_reminded ? `@${data.most_reminded.nickname}` : 'N/A'} - {data.most_reminded?.reminders_sent || 0} lần
              </Typography>
              <Chip label="Icon Con Rùa 🐢" size="small" sx={{ mt: 0.5, bgcolor: '#d81b60', color: '#fff' }} />
            </Box>
          </Paper>
        </Grid>
      </Grid>

      <Divider sx={{ mb: 3 }} />

      {/* Leaderboard */}
      <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>ĐIỂM UY TÍN TÀI CHÍNH</Typography>
      <List>
        {data.all_rankings.sort((a, b) => b.reputation_score - a.reputation_score).map((user, index) => (
          <ListItem key={user.id} disableGutters>
            <ListItemAvatar>
              <Avatar sx={{ bgcolor: index === 0 ? '#ffd700' : index === 1 ? '#c0c0c0' : index === 2 ? '#cd7f32' : '#e0e0e0' }}>
                {index + 1}
              </Avatar>
            </ListItemAvatar>
            <ListItemText 
              primary={`@${user.nickname} (${user.full_name})`}
              secondary={
                <Box sx={{ mt: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="caption">{user.reputation_score}/100 Điểm Uy Tín</Typography>
                    <Typography variant="caption" sx={{ fontWeight: 'bold' }}>
                      Hạng {user.reputation_score >= 90 ? 'S' : user.reputation_score >= 80 ? 'A' : user.reputation_score >= 60 ? 'B' : 'F'}
                    </Typography>
                  </Box>
                  <LinearProgress 
                    variant="determinate" 
                    value={user.reputation_score} 
                    sx={{ height: 8, borderRadius: 4 }}
                    color={user.reputation_score >= 80 ? "success" : user.reputation_score >= 50 ? "warning" : "error"}
                  />
                </Box>
              }
            />
          </ListItem>
        ))}
      </List>
      
      <Typography variant="caption" color="textSecondary" sx={{ mt: 3, display: 'block', textAlign: 'center' }}>
        * Ghi chú: Điểm uy tín dùng để tính toán thứ hạng và mở khóa các gói sticker, theme giao diện độc quyền.
      </Typography>
    </Box>
  );
};

export default RankingPage;
