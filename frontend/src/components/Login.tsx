import { useState } from 'react';
import { Box, TextField, Button, Typography, Paper } from '@mui/material';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import { Link as RouterLink } from 'react-router-dom';
import { Link } from '@mui/material';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e: any) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      const token = res.data.token;
      if (token) {
        localStorage.setItem('token', token);
        localStorage.setItem('userId', res.data.user.id);
        navigate('/');
      }
    } catch (err) {
      // TODO: show error
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper sx={{ p: 4, maxWidth: 480, mx: 'auto' }}>
      <Typography variant="h5" sx={{ mb: 2, fontWeight: 800 }}>Đăng nhập</Typography>
      <Box component="form" onSubmit={submit} sx={{ display: 'grid', gap: 2 }}>
        <TextField label="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <TextField label="Mật khẩu" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Button type="submit" variant="contained" disabled={loading}>{loading ? 'Đang...' : 'Đăng nhập'}</Button>
        <Box sx={{ textAlign: 'center' }}>
          <Typography variant="body2">Chưa có tài khoản? <Link component={RouterLink} to="/register">Đăng ký</Link></Typography>
        </Box>
      </Box>
    </Paper>
  );
};

export default Login;
