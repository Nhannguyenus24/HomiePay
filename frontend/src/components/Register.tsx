import { useState } from 'react';
import { Box, TextField, Button, Typography, Paper } from '@mui/material';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';

const Register = () => {
  const [fullName, setFullName] = useState('');
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e: any) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/register', { full_name: fullName, nickname, email, phone_number: phone, password });
      navigate('/login');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper sx={{ p: 4, maxWidth: 560, mx: 'auto' }}>
      <Typography variant="h5" sx={{ mb: 2, fontWeight: 800 }}>Đăng ký</Typography>
      <Box component="form" onSubmit={submit} sx={{ display: 'grid', gap: 2 }}>
        <TextField label="Họ và tên" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        <TextField label="Biệt danh" value={nickname} onChange={(e) => setNickname(e.target.value)} required />
        <TextField label="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <TextField label="Số điện thoại" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <TextField label="Mật khẩu" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Button type="submit" variant="contained" disabled={loading}>{loading ? 'Đang...' : 'Đăng ký'}</Button>
      </Box>
    </Paper>
  );
};

export default Register;
