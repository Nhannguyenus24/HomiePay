import { useState, useEffect } from 'react';
import { Box, TextField, Button, Typography, Paper, Alert } from '@mui/material';
import { userService } from '../services/api';

const UserProfile = () => {
  const [fullName, setFullName] = useState('');
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  const userId = localStorage.getItem('userId');

  useEffect(() => {
    if (userId) {
      fetchUser();
    }
  }, [userId]);

  const fetchUser = async () => {
    try {
      const res = await userService.getUser(userId!);
      const user = res.data;
      setFullName(user.full_name || '');
      setNickname(user.nickname || '');
      setEmail(user.email || '');
      setPhone(user.phone_number || '');
    } catch (err) {
      console.error(err);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    
    setLoading(true);
    setMessage(null);
    try {
      await userService.updateUser(userId, {
        full_name: fullName,
        nickname,
        email,
        phone_number: phone
      });
      setMessage({ type: 'success', text: 'Cập nhật thông tin thành công!' });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Có lỗi xảy ra khi cập nhật.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper sx={{ p: 4, maxWidth: 560, mx: 'auto' }}>
      <Typography variant="h5" sx={{ mb: 2, fontWeight: 800 }}>Hồ sơ cá nhân</Typography>
      
      {message && (
        <Alert severity={message.type} sx={{ mb: 3 }}>
          {message.text}
        </Alert>
      )}

      <Box component="form" onSubmit={submit} sx={{ display: 'grid', gap: 2 }}>
        <TextField label="Họ và tên" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        <TextField label="Biệt danh" value={nickname} onChange={(e) => setNickname(e.target.value)} required />
        <TextField label="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <TextField label="Số điện thoại" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Button type="submit" variant="contained" disabled={loading}>{loading ? 'Đang lưu...' : 'Lưu thay đổi'}</Button>
      </Box>
    </Paper>
  );
};

export default UserProfile;
