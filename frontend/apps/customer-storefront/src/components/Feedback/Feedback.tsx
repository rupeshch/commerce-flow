import styles from './Feedback.module.css'

type FeedbackProps = {
  title?: string
  description?: string
}

export function LoadingState({
  title = 'Loading the collection',
  description = 'Getting product information ready. Please wait.',
}: FeedbackProps) {
  return (
    <div className={styles.state} role="status" aria-live="polite">
      <span className={styles.loadingBar} aria-hidden="true" />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  )
}

export function EmptyState({
  title = 'The collection is on its way',
  description = 'Live product browsing and product details are not available yet. Please check back in a future release.',
}: FeedbackProps) {
  return (
    <div className={styles.state}>
      <span className={styles.symbol} aria-hidden="true">
        ＋
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  )
}

export function ErrorState({
  title = 'We couldn’t load the collection',
  description = 'Product information is unavailable. Please try again later; nothing has been changed.',
}: FeedbackProps) {
  return (
    <div className={`${styles.state} ${styles.error}`} role="alert">
      <span className={styles.symbol} aria-hidden="true">
        !
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  )
}
