import Menu from '@mui/icons-material/Menu'
import { AppBar, Avatar, Box, Chip, IconButton, Toolbar, Typography } from '@mui/material'

interface AppHeaderProps {
  onOpen?: () => void
  expanded: boolean
}

export function AppHeader({ onOpen, expanded }: AppHeaderProps) {
  return (
    <AppBar position="static" color="inherit" elevation={0}
      sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
      <Toolbar sx={{ gap: { xs: 1, sm: 1.5 }, minHeight: 64 }}>
        {onOpen && (
          <IconButton edge="start" aria-label="Open navigation" aria-expanded={expanded} onClick={onOpen}>
            <Menu />
          </IconButton>
        )}
        <Typography sx={{ flexGrow: 1 }}>Catalog workspace</Typography>
        <Chip label="Sample data" size="small" />
        <Avatar sx={{ width: 36, height: 36, bgcolor: '#E5ECFC', color: 'primary.main', fontSize: 16 }}>A</Avatar>
        <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
          <Typography sx={{ fontWeight: 600 }}>Admin preview</Typography>
          <Typography variant="caption" color="text.secondary">No authentication</Typography>
        </Box>
      </Toolbar>
    </AppBar>
  )
}
