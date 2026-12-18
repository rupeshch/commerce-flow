// Server-side Vite configuration only. The operator supplies the approved YARP origin.
export function gatewayProxy(origin?: string) {
  if (!origin) return undefined
  let target: URL
  try {
    target = new URL(origin)
  } catch {
    throw new Error('Invalid YARP origin')
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(target.hostname)
  if (
    (target.protocol !== 'https:' && !(local && target.protocol === 'http:')) ||
    origin !== target.origin
  ) {
    throw new Error('Expected a bare YARP origin using HTTPS or local HTTP')
  }
  return {
    '^/api/v1/(customer|admin|common)(/|[?]|$)': {
      target: target.origin,
      changeOrigin: true,
      followRedirects: false,
    },
  }
}
