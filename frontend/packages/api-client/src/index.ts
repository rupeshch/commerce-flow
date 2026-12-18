type GatewayGroup = 'customer' | 'admin' | 'common'
type Failure = 'invalid-path' | 'http' | 'network' | 'invalid-response'

export class ApiError extends Error {
  readonly kind: Failure
  readonly status?: number

  constructor(kind: Failure, status?: number) {
    super('Gateway request failed: ' + kind)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
  }
}

interface GetOptions {
  query?: Record<string, string | number | boolean | undefined>
  signal?: AbortSignal
}

export function gatewayUrl(group: GatewayGroup, path: string, query?: GetOptions['query']) {
  // Accept raw, unreserved segments only. Never let a URL parser normalize a caller's path.
  if (
    !['customer', 'admin', 'common'].includes(group) ||
    !path.split('/').every((part) => /^[\w~-][\w.~-]*$/.test(part))
  ) {
    throw new ApiError('invalid-path')
  }

  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) params.set(key, String(value))
  }
  return '/api/v1/' + group + '/' + path + (params.size ? '?' + params : '')
}

export async function getJson<T>(
  group: GatewayGroup,
  path: string,
  options: GetOptions = {},
): Promise<T> {
  const url = gatewayUrl(group, path, options.query)
  const timeout = AbortSignal.timeout(30_000)
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout
  let response: Response
  try {
    signal.throwIfAborted()
    response = await fetch(url, {
      signal,
      redirect: 'error',
      mode: 'same-origin',
      headers: { Accept: 'application/json' },
    })
  } catch {
    if (options.signal?.aborted) throw new DOMException('Request cancelled', 'AbortError')
    throw new ApiError('network')
  }

  if (!response.ok) throw new ApiError('http', response.status)
  try {
    const result: T = await response.json()
    signal.throwIfAborted()
    return result
  } catch (error) {
    if (options.signal?.aborted) throw new DOMException('Request cancelled', 'AbortError')
    throw new ApiError(error instanceof SyntaxError ? 'invalid-response' : 'network')
  }
}
