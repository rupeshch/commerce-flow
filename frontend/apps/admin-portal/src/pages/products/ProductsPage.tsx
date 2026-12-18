import { useState } from 'react'
import {
  Box,
  Button,
  Pagination,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { Feedback } from '../../components/Feedback/Feedback'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import { StatusChip } from '../../components/StatusChip/StatusChip'
import { categories, products } from '../../features/catalog/fixtures/catalog'

const pageSize = 6
const price = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})
const active = products.filter((product) => product.status === 'Active').length
const totals = { Total: products.length, Active: active, Inactive: products.length - active }
const defaults = { query: '', category: '', status: '' }

export function ProductsPage() {
  const [filters, setFilters] = useState(defaults)
  const [page, setPage] = useState(1)
  const matches = products.filter(
    (product) =>
      (!filters.category || product.category === filters.category) &&
      (!filters.status || product.status === filters.status) &&
      [product.name, ...product.skus].some((value) => value.toLowerCase().includes(filters.query)),
  )
  const start = (page - 1) * pageSize
  const rows = matches.slice(start, start + pageSize)

  return (
    <>
      <PageHeader
        title="Products"
        description="Review your catalog, variants, base prices and product status."
      />
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: { xs: 1, sm: 2 },
          mb: 3,
        }}
      >
        {Object.entries(totals).map(([label, count]) => (
          <Paper
            variant="outlined"
            key={label}
            sx={{ p: { xs: 1.25, sm: 2.5 }, borderRadius: 1.5 }}
          >
            <Typography color="text.secondary" sx={{ fontSize: { xs: 12, sm: 14 } }}>
              {label}
              <Box component="span" sx={{ display: { xs: 'block', sm: 'inline' } }}>
                {' '}
                products
              </Box>
            </Typography>
            <Typography sx={{ fontWeight: 700, fontSize: 28 }}>{count}</Typography>
          </Paper>
        ))}
      </Box>
      <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
        <Box
          component="form"
          role="search"
          sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, p: 2 }}
          onSubmit={(event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            setFilters({
              query: String(data.get('query')).trim().toLowerCase(),
              category: String(data.get('category')),
              status: String(data.get('status')),
            })
            setPage(1)
          }}
          onReset={() => {
            setFilters(defaults)
            setPage(1)
          }}
        >
          <TextField
            name="query"
            label="Search name or SKU"
            type="search"
            sx={{ flex: { xs: '1 1 100%', lg: '2 1 240px' } }}
          />
          <TextField
            select
            name="category"
            label="Category"
            defaultValue=""
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            sx={{ flex: '1 1 150px' }}
          >
            <option value="">All categories</option>
            {categories.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </TextField>
          <TextField
            select
            name="status"
            label="Status"
            defaultValue=""
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            sx={{ flex: '1 1 140px' }}
          >
            <option value="">All statuses</option>
            <option>Active</option>
            <option>Inactive</option>
          </TextField>
          <Stack direction="row" sx={{ gap: 1.5 }}>
            <Button type="submit" variant="contained">
              Apply
            </Button>
            <Button type="reset">Reset</Button>
          </Stack>
        </Box>
        {rows.length === 0 ? (
          <Feedback
            state="empty"
            message="No products found. Change your filters or reset your search."
          />
        ) : (
          <>
            <TableContainer tabIndex={0} role="region" aria-label="Product results">
              <Table aria-label="Products" sx={{ minWidth: 690 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Product</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell>SKU / variants</TableCell>
                    <TableCell>Base price</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell component="th" scope="row">
                        <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center' }}>
                          <Box
                            component="img"
                            alt=""
                            src={product.image}
                            sx={{ width: 44, height: 44, borderRadius: 1, objectFit: 'cover' }}
                          />
                          <Box>
                            <Typography sx={{ fontWeight: 600 }}>{product.name}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              Product #{String(product.id).padStart(3, '0')}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell>{product.category}</TableCell>
                      <TableCell>
                        {product.skus[0]}
                        <Typography component="div" variant="caption" color="text.secondary">
                          {product.skus.length} {product.skus.length === 1 ? 'variant' : 'variants'}
                        </Typography>
                      </TableCell>
                      <TableCell>{price.format(product.price)}</TableCell>
                      <TableCell>
                        <StatusChip status={product.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <Stack
              direction="row"
              sx={{
                alignItems: 'center',
                justifyContent: 'space-between',
                p: 1.5,
                gap: 1,
                flexWrap: 'wrap',
              }}
            >
              <Typography role="status" color="text.secondary">
                Showing {start + 1}–{start + rows.length} of {matches.length}
              </Typography>
              {matches.length > pageSize && (
                <Pagination
                  shape="rounded"
                  color="primary"
                  hidePrevButton
                  hideNextButton
                  count={Math.ceil(matches.length / pageSize)}
                  page={page}
                  onChange={(_, value) => setPage(value)}
                />
              )}
            </Stack>
          </>
        )}
      </Paper>
    </>
  )
}
