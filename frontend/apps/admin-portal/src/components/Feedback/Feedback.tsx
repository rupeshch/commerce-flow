import { Alert, CircularProgress } from '@mui/material'

interface FeedbackProps {
  state: 'loading' | 'empty' | 'error'
  message: string
}

export function Feedback({ state, message }: FeedbackProps) {
  const error = state === 'error'
  return (
    <Alert
      severity={error ? 'error' : 'info'}
      role={error ? 'alert' : 'status'}
      icon={state === 'loading' ? <CircularProgress size={20} aria-hidden /> : undefined}
    >
      {message}
    </Alert>
  )
}
