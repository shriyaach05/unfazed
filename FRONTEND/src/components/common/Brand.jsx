import { Link } from 'react-router-dom';

// The wordmark lives here, so renaming the product is a one-line change.
export const BRAND_NAME = 'Unfazed';

export default function Brand({ to = '/' }) {
  return (
    <Link to={to} className="brand" aria-label={`${BRAND_NAME} home`}>
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M16 3c7.2 0 13 5.1 13 12.6S23.2 29 15.6 29 3 23.6 3 16.2 8.9 3 16 3z" fill="var(--brand)" />
        <circle cx="21.5" cy="11.5" r="4.6" fill="var(--peach)" />
      </svg>
      <span>{BRAND_NAME}</span>
    </Link>
  );
}
