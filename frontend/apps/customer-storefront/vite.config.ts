import { sharedTestOptions } from '../../vitest.shared.ts'
import { gatewayProxy } from '@commerceflow/api-client/dev-proxy'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command, mode, isPreview }) => ({
  define: {
    'import.meta.env.CF_FIXTURES':
      command === 'serve' &&
      !isPreview &&
      (mode === 'test' || (mode === 'development' && process.env.CF_FIXTURES !== 'false')),
  },
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    ...sharedTestOptions,
    unstubEnvs: true,
    unstubGlobals: true,
  },
  server: {
    host: 'localhost',
    proxy:
      command === 'serve' && mode === 'development' && !isPreview
        ? gatewayProxy(process.env.COMMERCEFLOW_YARP_ORIGIN)
        : undefined,
    port: 5173,
    strictPort: true,
  },
}))
