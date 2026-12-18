import { afterEach, expect, it, vi } from 'vitest'
import { ApiError, gatewayUrl, getJson } from './index'
import { gatewayProxy } from './devProxy'

afterEach(() => vi.unstubAllGlobals())

it.each(['customer', 'admin', 'common'] as const)(
  'restricts %s URLs and encodes query values',
  (group) => {
    expect(
      gatewayUrl(group, 'items/abc-1', {
        'q&': 'tea + #/ह',
        page: 0,
        active: false,
        other: undefined,
      }),
    ).toBe('/api/v1/' + group + '/items/abc-1?q%26=tea+%2B+%23%2F%E0%A4%B9&page=0&active=false')
  },
)

it.each([
  '',
  '/items',
  '//example.org',
  'https://example.org',
  'x/..',
  '../admin',
  'x/./y',
  'x/%2e%2e/y',
  '%252F',
  'x\\..\\admin',
  'a?b',
  'x#y',
  'a//b',
  'x\n/y',
])('rejects %j before fetch', async (path) => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  await expect(getJson('customer', path)).rejects.toMatchObject({ kind: 'invalid-path' })
  expect(fetch).not.toHaveBeenCalled()
})

it('checks the route group at runtime', () => {
  // @ts-expect-error Invalid callers must not escape the three groups.
  expect(() => gatewayUrl('../other', 'items')).toThrow(ApiError)
})

it('reads JSON once and forbids cross-origin and redirect requests', async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ count: 1 }))
  vi.stubGlobal('fetch', fetch)
  const result = await getJson<{ count: number }>('customer', 'items')
  expect(result.count).toBe(1)
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    '/api/v1/customer/items',
    expect.objectContaining({ mode: 'same-origin', redirect: 'error' }),
  )
})

it.each([
  ['http', () => Promise.resolve(new Response('private', { status: 403 })), 403],
  ['network', () => Promise.reject(new Error('private')), undefined],
  ['invalid-response', () => Promise.resolve(new Response('private')), undefined],
] as const)('maps %s errors without leaking details or retrying', async (kind, respond, status) => {
  const fetch = vi.fn(respond)
  vi.stubGlobal('fetch', fetch)
  const error = await getJson('admin', 'items', { query: { q: 'private' } }).catch((e) => e)
  expect(error).toBeInstanceOf(ApiError)
  expect(error).toMatchObject({ kind, status })
  expect(String(error) + JSON.stringify(error)).not.toContain('private')
  expect(fetch).toHaveBeenCalledTimes(1)
})

it('propagates cancellation through fetch without exposing the abort reason', async () => {
  const controller = new AbortController()
  const fetch = vi.fn(
    (_url, { signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason))
      }),
  )
  vi.stubGlobal('fetch', fetch)
  const result = getJson('customer', 'items', { signal: controller.signal })
  controller.abort('private')
  await expect(result).rejects.toMatchObject({ name: 'AbortError', message: 'Request cancelled' })
  await expect(getJson('customer', 'items', { signal: controller.signal })).rejects.toMatchObject({
    name: 'AbortError',
  })
  expect(fetch).toHaveBeenCalledTimes(1)
})

it('preserves cancellation while reading a response', async () => {
  const controller = new AbortController()
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => {
        controller.abort()
        return {}
      },
    }),
  )
  await expect(getJson('admin', 'items', { signal: controller.signal })).rejects.toMatchObject({
    name: 'AbortError',
  })
})

it('leaves proxying off by default and limits configured forwarding to gateway groups', () => {
  expect(gatewayProxy()).toBeUndefined()
  for (const value of [
    '//example.org',
    'https://example.org/path',
    'http://example.org',
    'https://user@example.org',
  ]) {
    expect(() => gatewayProxy(value)).toThrow()
  }
  const proxy = gatewayProxy('https://gateway.example')!
  const [pattern] = Object.keys(proxy)
  expect('/api/v1/common/items').toMatch(new RegExp(pattern))
  expect('/api/v1/administrator').not.toMatch(new RegExp(pattern))
  expect('/api/v1/private').not.toMatch(new RegExp(pattern))
})
