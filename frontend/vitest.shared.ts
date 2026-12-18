export const sharedTestOptions = {
  maxWorkers: 1,
  coverage: {
    provider: 'v8' as const,
    include: ['src/**/*.{ts,tsx}'],
    exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/**/*.d.ts'],
    reporter: ['text', 'html', 'json-summary', 'lcov'],
    processingConcurrency: 1,
    reportOnFailure: true,
  },
}
