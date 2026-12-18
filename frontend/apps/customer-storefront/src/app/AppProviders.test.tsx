import { getJson } from '@commerceflow/api-client'
import { useQueryClient } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { AppProviders } from './AppProviders'

it('keeps the same query cache across renders and isolates separate app mounts', () => {
  const first = renderHook(() => useQueryClient(), { wrapper: AppProviders })
  const client = first.result.current
  expect(client.getDefaultOptions()).toMatchObject({
    queries: { staleTime: 30_000, retry: false, refetchOnWindowFocus: false },
    mutations: { retry: false },
  })
  first.rerender()
  expect(first.result.current).toBe(client)
  const second = renderHook(() => useQueryClient(), { wrapper: AppProviders })
  expect(second.result.current).not.toBe(client)
})

it('uses the shared client for cancellable customer queries and caches fresh results', async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ count: 2 }))
  vi.stubGlobal('fetch', fetch)
  const { result } = renderHook(() => useQueryClient(), { wrapper: AppProviders })
  const read = () =>
    result.current.fetchQuery({
      queryKey: ['example'],
      queryFn: ({ signal }) => getJson<{ count: number }>('customer', 'example', { signal }),
    })
  await expect(read()).resolves.toEqual({ count: 2 })
  await expect(read()).resolves.toEqual({ count: 2 })
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    '/api/v1/customer/example',
    expect.objectContaining({ signal: expect.any(AbortSignal) }),
  )
})
