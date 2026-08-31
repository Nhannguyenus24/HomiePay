import { ThemeProvider, CssBaseline, Box, Container, AppBar, Toolbar, Typography, Button, CircularProgress } from '@mui/material';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, Navigate, useLocation } from 'react-router-dom';
import { useEffect, useState, lazy, Suspense, type ReactElement } from 'react';
import theme from './theme';

// Route-level code splitting: each screen is its own chunk, so the initial
// load only ships what the first page needs. Heavy deps (recharts, big
// screens) never enter the entry bundle.
const Dashboard = lazy(() => import('./components/Dashboard'));
const GroupList = lazy(() => import('./components/GroupList'));
const GroupDetail = lazy(() => import('./components/GroupDetail'));
const SettlementPage = lazy(() => import('./components/SettlementPage'));
const RankingPage = lazy(() => import('./components/RankingPage'));
const Login = lazy(() => import('./components/Login'));
const Register = lazy(() => import('./components/Register'));
const UserProfile = lazy(() => import('./components/UserProfile'));

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Box sx={{ flexGrow: 1 }}>
          <AppBar position="static" color="transparent" elevation={0} sx={{ borderBottom: '2px solid #000' }}>
            <Container maxWidth="lg" sx={{ px: { xs: 1.5, sm: 3 } }}>
              <Toolbar
                disableGutters
                sx={{
                  py: { xs: 1, sm: 0 },
                  flexWrap: { xs: 'wrap', sm: 'nowrap' },
                  gap: { xs: 1, sm: 0 },
                }}
              >
                <Typography
                  variant="h6"
                  component="div"
                  sx={{ flexGrow: 1, fontWeight: 900, letterSpacing: -1, fontSize: { xs: '1rem', sm: '1.25rem' } }}
                >
                  SHARECOST
                </Typography>
                <Button component={Link} to="/" color="inherit" sx={{ mr: { sm: 2 }, px: { xs: 1, sm: 2 }, fontSize: { xs: '0.8rem', sm: '0.95rem' } }}>Home</Button>
                <Button component={Link} to="/groups" color="inherit" sx={{ mr: { sm: 2 }, px: { xs: 1, sm: 2 }, fontSize: { xs: '0.8rem', sm: '0.95rem' } }}>Groups</Button>
                <AuthButtons />
              </Toolbar>
            </Container>
          </AppBar>

          <Container maxWidth="lg" sx={{ mt: { xs: 2, sm: 4 }, px: { xs: 1.5, sm: 3 } }}>
                    <Suspense fallback={<Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>}>
                      <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />

                        {/* Protected routes */}
                        <Route path="/" element={<RequireAuth><Dashboard /></RequireAuth>} />
                        <Route path="/profile" element={<RequireAuth><UserProfile /></RequireAuth>} />
                        <Route path="/groups" element={<RequireAuth><GroupList /></RequireAuth>} />
                        <Route path="/groups/:groupId" element={<RequireAuth><GroupDetail /></RequireAuth>} />
                        <Route path="/groups/:groupId/settlement" element={<RequireAuth><SettlementPage /></RequireAuth>} />
                        <Route path="/groups/:groupId/rankings" element={<RequireAuth><RankingPage /></RequireAuth>} />
                      </Routes>
                    </Suspense>
          </Container>
        </Box>
      </Router>
    </ThemeProvider>
  );
}

export default App;

function AuthButtons() {
  const [token, setToken] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    setToken(localStorage.getItem('token'));
    const onStorage = () => setToken(localStorage.getItem('token'));
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    navigate('/login');
  };

  if (!token) {
    return (
      <>
        <Button component={Link} to="/login" color="inherit" sx={{ mr: { sm: 2 } }}>Đăng nhập</Button>
        <Button component={Link} to="/register" color="inherit" variant="outlined">Đăng ký</Button>
      </>
    );
  }

  return (
    <>
      <Button component={Link} to="/profile" color="inherit" sx={{ mr: { sm: 2 } }}>⚙️ Hồ sơ</Button>
      <Button onClick={logout} color="inherit">Đăng xuất</Button>
    </>
  );
}

        function RequireAuth({ children }: { children: ReactElement }) {
          const location = useLocation();
          const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
          if (!token) {
            return <Navigate to="/login" state={{ from: location }} replace />;
          }
          return children;
        }
