import { Link, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router'

export function NotFoundPage() {
  return (
    <>
      <Typography variant="h1" sx={{ mb: 2 }}>
        Page not found
      </Typography>
      <Link component={RouterLink} to="/products">
        Return to products
      </Link>
    </>
  )
}
