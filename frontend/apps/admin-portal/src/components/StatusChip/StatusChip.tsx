import { Chip } from '@mui/material'
import { alpha } from '@mui/material/styles'

export function StatusChip({ status }: { status: 'Active' | 'Inactive' }) {
  const tone = status === 'Active' ? 'success' : 'warning'
  return (
    <Chip
      label={status}
      size="small"
      sx={(theme) => ({
        fontWeight: 600,
        borderRadius: 1,
        color: theme.palette[tone].main,
        bgcolor: alpha(theme.palette[tone].main, 0.1),
        '&::before': {
          content: '""',
          width: 7,
          height: 7,
          ml: 1,
          bgcolor: 'currentColor',
          borderRadius: '50%',
        },
      })}
    />
  )
}
