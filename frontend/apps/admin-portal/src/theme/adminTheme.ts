import { createTheme } from '@mui/material/styles'

export const adminTheme = createTheme({
  palette: {
    primary: { main: '#2457B7' },
    text: { primary: '#18243A', secondary: '#58677D' },
    background: { default: '#F4F6FA', paper: '#FFFFFF' },
    divider: '#D9E0EA',
    success: { main: '#14643B' },
    warning: { main: '#83510C' },
    error: { main: '#B42318' },
  },
  typography: {
    fontFamily: '"Segoe UI", Arial, sans-serif',
    body1: { fontSize: '0.875rem' },
    h1: { fontSize: '2rem', fontWeight: 700, letterSpacing: '-0.03em' },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  shape: { borderRadius: 8 },
  spacing: 8,
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        'body :focus-visible': { outline: '3px solid #1266CC', outlineOffset: 2 },
        'main:focus-visible, [role="region"]:focus-visible': { outlineOffset: -3 },
      },
    },
    MuiButton: {
      defaultProps: { variant: 'outlined', disableElevation: true },
      styleOverrides: { root: { minHeight: 44 } },
    },
    MuiIconButton: { styleOverrides: { root: { minWidth: 44, minHeight: 44 } } },
    MuiOutlinedInput: { styleOverrides: { root: { minHeight: 44, fontSize: '0.875rem' } } },
    MuiTextField: { defaultProps: { size: 'small' } },
    MuiTableCell: {
      styleOverrides: {
        root: ({ theme }) => ({
          padding: '12px 16px',
          [theme.breakpoints.down('lg')]: { paddingInline: 10 },
        }),
        head: {
          backgroundColor: '#F7F9FC',
          fontWeight: 600,
          fontSize: '0.8125rem',
          whiteSpace: 'nowrap',
        },
      },
    },
    MuiPaginationItem: { styleOverrides: { root: { minWidth: 44, height: 44 } } },
  },
})
