import { ThemeProvider, CssBaseline, Box, Container, AppBar, Toolbar, Typography, Button } from '@mui/material';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import theme from './theme';
import Dashboard from './components/Dashboard';
import GroupList from './components/GroupList';
import GroupDetail from './components/GroupDetail';
import SettlementPage from './components/SettlementPage';

const Ranking = () => <Typography variant="h4">Ranking (Coming Soon)</Typography>;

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
                <Button component={Link} to="/ranking" color="inherit" sx={{ px: { xs: 1, sm: 2 }, fontSize: { xs: '0.8rem', sm: '0.95rem' } }}>Ranking</Button>
              </Toolbar>
            </Container>
          </AppBar>

          <Container maxWidth="lg" sx={{ mt: { xs: 2, sm: 4 }, px: { xs: 1.5, sm: 3 } }}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/groups" element={<GroupList />} />
              <Route path="/groups/:groupId" element={<GroupDetail />} />
              <Route path="/groups/:groupId/settlement" element={<SettlementPage />} />
              <Route path="/ranking" element={<Ranking />} />
            </Routes>
          </Container>
        </Box>
      </Router>
    </ThemeProvider>
  );
}

export default App;
