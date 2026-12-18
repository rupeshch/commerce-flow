import { useState } from 'react'
import {
  Box,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
} from '@mui/material'
import { Feedback } from '../../components/Feedback/Feedback'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import { categories, products } from '../../features/catalog/fixtures/catalog'

export function CategoriesPage() {
  const [query, setQuery] = useState('')
  const matches = categories.filter((name) => name.toLowerCase().includes(query))

  return (
    <>
      <PageHeader title="Categories" description="Organize products into clear shopping groups." />
      <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
        <Box
          component="form"
          role="search"
          sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, p: 2 }}
          onSubmit={(event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            setQuery(String(data.get('category')).trim().toLowerCase())
          }}
          onReset={() => setQuery('')}
        >
          <TextField
            type="search"
            name="category"
            label="Search categories"
            sx={{ flex: '1 1 240px' }}
          />
          <Button type="submit" variant="contained">
            Search
          </Button>
          <Button type="reset">Reset</Button>
        </Box>
        {matches.length === 0 ? (
          <Feedback
            state="empty"
            message="No categories found. Try another name or reset your search."
          />
        ) : (
          <TableContainer>
            <Table aria-label="Categories">
              <TableHead>
                <TableRow>
                  <TableCell>Category</TableCell>
                  <TableCell>Products</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {matches.map((name) => (
                  <TableRow key={name}>
                    <TableCell component="th" scope="row" sx={{ fontWeight: 600 }}>
                      {name}
                    </TableCell>
                    <TableCell>
                      {products.filter((product) => product.category === name).length}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </>
  )
}
