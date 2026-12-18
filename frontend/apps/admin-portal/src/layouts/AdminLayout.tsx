import { useState, type ReactNode } from 'react'
import { Box, Drawer, Link, useMediaQuery, useTheme } from '@mui/material'
import { AppHeader } from '../components/AppHeader/AppHeader'
import { Sidebar, type Section } from '../components/Sidebar/Sidebar'

interface AdminLayoutProps {
  section: Section
  onSelect: (section: Section) => void
  children: ReactNode
}

export function AdminLayout({ section, onSelect, children }: AdminLayoutProps) {
  const desktop = useMediaQuery(useTheme().breakpoints.up('md'))
  const [open, setOpen] = useState(false)
  if (desktop && open) setOpen(false)

  function close() {
    setOpen(false)
  }

  return (
    <Box sx={{ display: 'flex' }}>
      <Link href="#main-content" sx={{ position: 'absolute', top: -100, left: 8, p: 1.5,
        bgcolor: 'background.paper', zIndex: 'tooltip', '&:focus': { top: 8 } }}>
        Skip to main content
      </Link>
      <Drawer variant={desktop ? 'permanent' : 'temporary'} open={open} onClose={close}
        sx={{ width: desktop ? 240 : 0, flexShrink: 0 }}
        slotProps={{ paper: { 'aria-label': 'Admin menu', sx: { width: desktop ? 240 : 280, maxWidth: '100%' } } }}>
        <Sidebar section={section} onClose={desktop ? undefined : close}
          onSelect={name => { onSelect(name); close() }} />
      </Drawer>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <AppHeader expanded={open} onOpen={desktop ? undefined : () => setOpen(true)} />
        <Box component="main" id="main-content" tabIndex={-1}
          sx={{ maxWidth: 1440, mx: 'auto', p: { xs: 2, sm: 3, md: 4 } }}>
          {children}
        </Box>
      </Box>
    </Box>
  )
}
