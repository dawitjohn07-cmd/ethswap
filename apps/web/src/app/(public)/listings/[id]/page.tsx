'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeftRight,
  Bookmark,
  Flag,
  MapPin,
  Package,
  User,
} from 'lucide-react';
import {
  formatEtbMinor,
  LISTING_CONDITION_LABELS,
  ListingCondition,
} from '@ethswap/domain-types';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Button,
  Card,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '@/components/ui/primitives';
import { ListingCard, ListingSummary } from '@/components/listings/listing-card';

interface ListingDetail {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  condition: ListingCondition;
  city: string;
  area: string;
  lookingFor: string;
  brand: string | null;
  model: string | null;
  approximateAge: string | null;
  accessories: string | null;
  defects: string | null;
  estimatedValueMinor: number | null;
  exchangePreferences: string | null;
  status: string;
  isSaved: boolean;
  category: { id: string; name: string; slug: string };
  owner: {
    id: string;
    displayName: string;
    city: string | null;
    area: string | null;
    memberSince: string;
  };
  images: Array<{ id: string; url: string; altText: string | null }>;
}

export default function ListingDetailPage() {
  const params = useParams<{ id: string }>();
  const { member } = useAuth();
  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [suggestions, setSuggestions] = useState<ListingSummary[]>([]);
  const [selectedImg, setSelectedImg] = useState(0);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    setLoading(true);
    Promise.all([
      apiRequest<ListingDetail>(`/listings/${params.id}`),
      apiRequest<{ suggestions: ListingSummary[] }>(
        `/discovery/suggestions/${params.id}`,
      ).catch(() => ({ data: { suggestions: [] } })),
    ])
      .then(([detailRes, sugRes]) => {
        setListing(detailRes.data);
        setSuggestions(sugRes.data.suggestions);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Listing not found.'),
      )
      .finally(() => setLoading(false));
  }, [params?.id]);

  const toggleSave = async () => {
    if (!listing || !member) return;
    setSaving(true);
    try {
      if (listing.isSaved) {
        await apiRequest(`/listings/${listing.id}/saved`, { method: 'DELETE' });
        setListing({ ...listing, isSaved: false });
      } else {
        await apiRequest(`/listings/${listing.id}/saved`, { method: 'POST' });
        setListing({ ...listing, isSaved: true });
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading listing details..." />;
  if (error || !listing) {
    return <ErrorState message={error ?? 'Listing not found.'} />;
  }

  const isOwner = member?.id === listing.ownerId;

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Image Gallery */}
        <div className="space-y-3 lg:col-span-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            {listing.images[selectedImg]?.url ? (
              <img
                src={listing.images[selectedImg].url}
                alt={listing.images[selectedImg].altText || listing.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-slate-400">
                <Package className="h-14 w-14" aria-hidden="true" />
              </div>
            )}
          </div>
          {listing.images.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto">
              {listing.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImg(idx)}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                    idx === selectedImg ? 'border-emerald-600' : 'border-slate-200'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.altText || `Photo ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}

          <Card>
            <h2 className="text-base font-semibold text-slate-900">Item Description</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
              {listing.description}
            </p>

            <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
              {listing.brand ? (
                <div>
                  <dt className="text-xs text-slate-500">Brand</dt>
                  <dd className="font-medium text-slate-900">{listing.brand}</dd>
                </div>
              ) : null}
              {listing.model ? (
                <div>
                  <dt className="text-xs text-slate-500">Model</dt>
                  <dd className="font-medium text-slate-900">{listing.model}</dd>
                </div>
              ) : null}
              {listing.approximateAge ? (
                <div>
                  <dt className="text-xs text-slate-500">Approximate Age</dt>
                  <dd className="font-medium text-slate-900">{listing.approximateAge}</dd>
                </div>
              ) : null}
              {listing.accessories ? (
                <div>
                  <dt className="text-xs text-slate-500">Accessories Included</dt>
                  <dd className="font-medium text-slate-900">{listing.accessories}</dd>
                </div>
              ) : null}
              {listing.defects ? (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-slate-500">Disclosed Defects</dt>
                  <dd className="font-medium text-slate-900">{listing.defects}</dd>
                </div>
              ) : null}
            </dl>
          </Card>
        </div>

        {/* Action & Summary Sidebar */}
        <div className="space-y-4">
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                {listing.category.name}
              </span>
              <StatusBadge status={listing.status} />
            </div>

            <h1 className="text-xl font-bold text-slate-900">{listing.title}</h1>

            <div className="flex flex-wrap gap-3 text-xs text-slate-600">
              <span className="rounded-md bg-slate-100 px-2.5 py-1 font-medium">
                Condition: {LISTING_CONDITION_LABELS[listing.condition] ?? listing.condition}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {listing.city}, {listing.area}
              </span>
            </div>

            {listing.estimatedValueMinor !== null ? (
              <div className="rounded-lg bg-slate-50 p-3 text-sm">
                <span className="text-xs text-slate-500">Owner&apos;s estimate (not an appraisal)</span>
                <p className="font-semibold text-slate-900">
                  {formatEtbMinor(listing.estimatedValueMinor)}
                </p>
              </div>
            ) : null}

            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
                Looking for in return
              </p>
              <p className="mt-1 text-sm text-emerald-950">{listing.lookingFor}</p>
            </div>

            {isOwner ? (
              <Link href={`/my-listings/${listing.id}/edit`} className="block">
                <Button className="w-full" variant="secondary">
                  Manage My Listing
                </Button>
              </Link>
            ) : listing.status === 'ACTIVE' ? (
              member ? (
                <Link
                  href={`/proposals/new?requestedListingId=${listing.id}`}
                  className="block"
                >
                  <Button className="w-full" size="lg">
                    <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                    Propose Exchange
                  </Button>
                </Link>
              ) : (
                <Link href="/login" className="block">
                  <Button className="w-full" size="lg">
                    Sign in to Propose Exchange
                  </Button>
                </Link>
              )
            ) : (
              <p className="rounded-lg bg-slate-100 p-3 text-center text-xs text-slate-600">
                This listing is currently {listing.status.toLowerCase()} and not accepting new proposals.
              </p>
            )}

            {member && !isOwner ? (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => void toggleSave()}
                  disabled={saving}
                >
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                  {listing.isSaved ? 'Saved' : 'Save'}
                </Button>
                <Link
                  href={`/report?targetType=LISTING&targetId=${listing.id}`}
                  className="flex-1"
                >
                  <Button variant="outline" className="w-full">
                    <Flag className="h-4 w-4" aria-hidden="true" />
                    Report
                  </Button>
                </Link>
              </div>
            ) : null}
          </Card>

          <Card>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                <User className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <Link
                  href={`/members/${listing.owner.id}`}
                  className="font-semibold text-slate-900 hover:text-emerald-800 hover:underline"
                >
                  {listing.owner.displayName}
                </Link>
                <p className="text-xs text-slate-500">
                  {listing.owner.city || 'Ethiopia'} · Member since{' '}
                  {new Date(listing.owner.memberSince).getFullYear()}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Advisory Suggestions (Section 3.4) */}
      {suggestions.length > 0 ? (
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Related Listings (Advisory Suggestions)
            </h2>
            <p className="text-xs text-slate-500">
              Based on category, city, and keyword overlap. Suggestions are advisory—not a guaranteed match.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {suggestions.slice(0, 4).map((s) => (
              <ListingCard key={s.id} listing={s} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
