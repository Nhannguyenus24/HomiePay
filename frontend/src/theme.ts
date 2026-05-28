import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#000000',
    },
    secondary: {
      main: '#aa3bff',
    },
    background: {
      default: '#f4f3ec',
    },
  },
  typography: {
    fontFamily: 'Inter, system-ui, sans-serif',
    h1: {
      fontWeight: 800,
    },
    h2: {
      fontWeight: 800,
    },
    h3: {
      fontWeight: 800,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: 'none',
          fontWeight: 700,
          border: '2px solid #000',
          boxShadow: '4px 4px 0px 0px #000',
          '&:hover': {
            boxShadow: '2px 2px 0px 0px #000',
            transform: 'translate(2px, 2px)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          border: '2px solid #000',
          boxShadow: '6px 6px 0px 0px #000',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          border: '2px solid #000',
          boxShadow: '6px 6px 0px 0px #000',
        },
      },
    },
  },
});

export default theme;
