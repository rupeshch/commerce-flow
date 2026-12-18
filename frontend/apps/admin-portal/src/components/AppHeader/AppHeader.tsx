import Menu from '@mui/icons-material/Menu'
import { AppBar, Chip, IconButton, Toolbar, Typography } from '@mui/material'

interface AppHeaderProps {
  onOpen?: () => void
  expanded: boolean
}

export function AppHeader({ onOpen, expanded }: AppHeaderProps) {
  return (
    <AppBar
      position="static"
      color="inherit"
      elevation={0}
      sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}
    >
      <Toolbar sx={{ gap: { xs: 1, sm: 1.5 }, minHeight: 64 }}>
        {onOpen && (
          <IconButton
            edge="start"
            aria-label="Open navigation"
            aria-expanded={expanded}
            onClick={onOpen}
          >
            <Menu />
          </IconButton>
        )}
        <Typography sx={{ flexGrow: 1 }}>Catalog workspace</Typography>
        {import.meta.env.DEV && import.meta.env.CF_FIXTURES && (
          <Chip label="Sample data" size="small" />
        )}
      </Toolbar>
    </AppBar>
  )
}
