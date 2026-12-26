import Link from 'next/link';
import { Button } from '@/components/ui/primitives';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <h1 className="text-3xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-sm text-slate-600">
        The listing, exchange, or page you requested does not exist or is no longer available.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/">
          <Button>Back to Home</Button>
        </Link>
        <Link href="/browse">
          <Button variant="outline">Browse Listings</Button>
        </Link>
      </div>
    </div>
  );
}
