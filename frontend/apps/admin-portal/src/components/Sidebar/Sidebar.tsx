import CategoryOutlined from '@mui/icons-material/CategoryOutlined'
import Close from '@mui/icons-material/Close'
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined'
import WarehouseOutlined from '@mui/icons-material/WarehouseOutlined'
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined'
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined'
import PeopleOutlined from '@mui/icons-material/PeopleOutlined'
import AssignmentReturnOutlined from '@mui/icons-material/AssignmentReturnOutlined'
import AssessmentOutlined from '@mui/icons-material/AssessmentOutlined'
import ViewListOutlined from '@mui/icons-material/ViewListOutlined'
import { Box, IconButton, List, ListItemButton, Stack, Typography } from '@mui/material'
import brand from '../../assets/brand.svg'

const catalog = { Products: ViewListOutlined, Categories: CategoryOutlined }
export type Section = keyof typeof catalog

const future = {
  Inventory: Inventory2Outlined,
  Warehouses: WarehouseOutlined,
  Orders: ReceiptLongOutlined,
  Payments: PaymentsOutlined,
  Customers: PeopleOutlined,
  Returns: AssignmentReturnOutlined,
  Reports: AssessmentOutlined,
}

interface SidebarProps {
  section: Section
  onSelect: (section: Section) => void
  onClose?: () => void
}

export function Sidebar({ section, onSelect, onClose }: SidebarProps) {
  return (
    <Box sx={{ px: 1.5, py: 2 }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, px: 0.5, mb: 3 }}>
        <img src={brand} width={38} height={38} alt="" />
        <Box sx={{ flexGrow: 1 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 16 }}>CommerceFlow</Typography>
          <Typography variant="caption" color="text.secondary">Operations</Typography>
        </Box>
        {onClose && <IconButton aria-label="Close navigation" onClick={onClose}><Close /></IconButton>}
      </Stack>
      <Box component="nav" aria-label="Admin navigation">
        <Typography variant="overline" color="text.secondary" sx={{ px: 1 }}>Catalog</Typography>
        <List component="div" disablePadding>
          {(Object.keys(catalog) as Section[]).map(name => {
            const Icon = catalog[name]
            const selected = section === name
            return (
              <ListItemButton key={name} component="button" selected={selected}
                aria-current={selected ? 'page' : undefined} onClick={() => onSelect(name)}
                sx={{ width: '100%', gap: 1.5, minHeight: 48, borderRadius: 1,
                  color: selected ? 'primary.main' : 'text.primary', fontWeight: selected ? 600 : 400 }}>
                <Icon fontSize="small" />{name}
              </ListItemButton>
            )
          })}
        </List>
        <Typography variant="overline" color="text.secondary" sx={{ display: 'block', mt: 2, px: 1 }}>
          Operations · Later
        </Typography>
        {Object.entries(future).map(([name, Icon]) => (
          <ListItemButton key={name} component="button" disabled
            sx={{ width: '100%', gap: 1.5, minHeight: 44, color: 'text.secondary', '&:disabled': { opacity: 1 } }}>
            <Icon fontSize="small" />{name}
          </ListItemButton>
        ))}
      </Box>
    </Box>
  )
}
