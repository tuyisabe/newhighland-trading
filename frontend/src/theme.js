import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1B4332',
      light: '#2D6A4F',
      dark: '#0F2A1F',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#40916C',
      light: '#52B788',
      dark: '#2D6A4F',
      contrastText: '#FFFFFF',
    },
    warning: {
      main: '#E76F51',
      light: '#F48C06',
      dark: '#C8553D',
      contrastText: '#FFFFFF',
    },
    background: {
      default: '#FFFFFF',
      paper: '#FFFFFF',
    },
    cream: {
      main: '#FAF7F2',
      dark: '#F2ECE1',
    },
    accent: {
      main: '#F48C06',
      hover: '#E07A00',
    },
    text: {
      primary: '#16241D',
      secondary: '#52635A',
    },
  },
  typography: {
    fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
    fontSize: 15.5,
    body1: {
      fontSize: '1.05rem',
      lineHeight: 1.65,
    },
    body2: {
      fontSize: '0.94rem',
      lineHeight: 1.55,
    },
    h1: {
      fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
      fontWeight: 800,
      letterSpacing: '-0.025em',
      lineHeight: 1.12,
    },
    h2: {
      fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
      fontWeight: 800,
      letterSpacing: '-0.02em',
      lineHeight: 1.2,
    },
    h3: {
      fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
      fontWeight: 700,
      letterSpacing: '-0.015em',
    },
    h4: {
      fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
      fontWeight: 700,
    },
    h5: {
      fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
      fontWeight: 700,
    },
    h6: {
      fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
      fontWeight: 700,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
      letterSpacing: '0.01em',
    },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '10px 22px',
          boxShadow: 'none',
          '&:hover': {
            boxShadow: '0 6px 18px rgba(27, 67, 50, 0.14)',
          },
        },
        containedWarning: {
          backgroundColor: '#E76F51',
          color: '#FFFFFF',
          '&:hover': {
            backgroundColor: '#D65A3C',
            boxShadow: '0 8px 22px rgba(231, 111, 81, 0.30)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          border: '1px solid rgba(27, 67, 50, 0.08)',
          boxShadow: '0 4px 20px rgba(22, 36, 29, 0.04)',
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        rounded: {
          borderRadius: 10,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderRadius: 999,
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        size: 'small',
      },
    },
  },
});

export default theme;
