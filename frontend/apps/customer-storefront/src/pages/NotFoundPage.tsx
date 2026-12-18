import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <>
      <h1>Page not found</h1>
      <p>
        We couldn’t find this page. <Link to="/">Return home</Link>
      </p>
    </>
  )
}
