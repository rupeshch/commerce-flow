import { Box, Breadcrumbs, Typography } from '@mui/material'

export function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <Box sx={{ mb: 3 }}>
      <Breadcrumbs aria-label="Breadcrumb" sx={{ mb: 1.5, fontSize: '0.8125rem' }}>
        <span>Catalog</span>
        <span aria-current="page">{title}</span>
      </Breadcrumbs>
      <Typography variant="h1" sx={{ fontSize: { xs: '1.625rem', sm: '2rem' }, mb: 0.5 }}>
        {title}
      </Typography>
      <Typography color="text.secondary">{description}</Typography>
    </Box>
  )
}
