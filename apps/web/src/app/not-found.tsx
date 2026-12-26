import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="eth-container py-20">
      <div className="empty-state mx-auto max-w-lg">
        <h1 className="mono text-5xl font-bold" style={{ color: 'var(--ink)' }}>
          404
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--ink-secondary)' }}>
          The listing, exchange, or page you requested does not exist or is no longer available.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/" className="btn btn-primary">
            Return Home
          </Link>
          <Link href="/browse" className="btn btn-outline">
            Browse Marketplace
          </Link>
        </div>
      </div>
    </div>
  );
}
