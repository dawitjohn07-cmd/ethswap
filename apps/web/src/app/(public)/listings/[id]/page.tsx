'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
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
import { ListingImageOrArt } from '@/components/listings/studio-artwork';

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
  viewCount: number;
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
  const ownerInitials = listing.owner.displayName
    .split(/\s+/)
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-10">
      <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
        <Link href="/browse" className="font-semibold" style={{ color: 'var(--ink-secondary)' }}>
          Marketplace
        </Link>{' '}
        / {listing.category.name} / <span>{listing.title}</span>
      </div>

      <div className="detail-layout">
        {/* Left: Gallery & Specs */}
        <div className="space-y-5">
          <div className="eth-card overflow-hidden">
            <div className="aspect-[4/3]" style={{ background: 'var(--bg-sunken)' }}>
              <ListingImageOrArt
                url={listing.images[selectedImg]?.url}
                alt={listing.images[selectedImg]?.altText || listing.title}
                categorySlug={listing.category.slug}
              />
            </div>
          </div>

          {listing.images.length > 1 ? (
            <div className="thumb-strip">
              {listing.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImg(idx)}
                  className={`thumb-btn ${idx === selectedImg ? 'active' : ''}`}
                >
                  <ListingImageOrArt
                    url={img.url}
                    alt={img.altText || `Photo ${idx + 1}`}
                    categorySlug={listing.category.slug}
                  />
                </button>
              ))}
            </div>
          ) : null}

          <Card>
            <h2 className="mb-2.5 text-base font-bold">Description</h2>
            <p
              className="mb-6 whitespace-pre-wrap text-sm leading-relaxed"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {listing.description}
            </p>

            <h3 className="mb-3 text-base font-bold">Technical Specs</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                { label: 'Brand', value: listing.brand || '—' },
                { label: 'Model', value: listing.model || '—' },
                { label: 'Approximate Age', value: listing.approximateAge || '—' },
                { label: 'Accessories', value: listing.accessories || 'None listed' },
              ].map((spec) => (
                <div key={spec.label} className="eth-card-sunken px-3.5 py-2.5">
                  <span
                    className="block text-[11px] font-bold uppercase"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    {spec.label}
                  </span>
                  <strong className="mt-0.5 block font-semibold">{spec.value}</strong>
                </div>
              ))}
              {listing.defects ? (
                <div className="eth-card-sunken col-span-2 px-3.5 py-2.5">
                  <span
                    className="block text-[11px] font-bold uppercase"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    Disclosed Defects
                  </span>
                  <strong className="mt-0.5 block font-semibold">{listing.defects}</strong>
                </div>
              ) : null}
            </div>
          </Card>
        </div>

        {/* Right: Sticky Action Dock */}
        <div className="sticky-dock">
          <Card>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <StatusBadge status={listing.status} />
              <span className="mono text-xs" style={{ color: 'var(--ink-muted)' }}>
                {listing.viewCount} views
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight">{listing.title}</h1>
            <div className="mb-4 mt-1 text-xs" style={{ color: 'var(--ink-muted)' }}>
              {LISTING_CONDITION_LABELS[listing.condition] ?? listing.condition} ·{' '}
              {listing.area}, {listing.city}
            </div>

            <div
              className="mb-3.5 rounded-xl p-3.5"
              style={{ background: 'var(--bg-sunken)' }}
            >
              <div
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--ink-muted)' }}
              >
                Owner&apos;s Estimate (Not an appraisal)
              </div>
              <div className="mono mt-0.5 text-2xl font-bold">
                {listing.estimatedValueMinor !== null
                  ? formatEtbMinor(listing.estimatedValueMinor)
                  : 'No estimate'}
              </div>
            </div>

            <div
              className="mb-4 rounded-xl p-3.5"
              style={{
                background: 'var(--accent-soft)',
                border: '1px solid var(--accent-border)',
              }}
            >
              <div
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--accent)' }}
              >
                ⇄ Looking For in Return
              </div>
              <div className="mt-1 text-sm font-semibold">{listing.lookingFor}</div>
            </div>

            {isOwner ? (
              <Link
                href={`/my-listings/${listing.id}/edit`}
                className="btn btn-primary btn-lg w-full"
              >
                Manage My Listing
              </Link>
            ) : listing.status === 'ACTIVE' ? (
              member ? (
                <Link
                  href={`/proposals/new?requestedListingId=${listing.id}`}
                  className="btn btn-accent btn-lg w-full"
                >
                  Propose Exchange →
                </Link>
              ) : (
                <Link href="/login" className="btn btn-accent btn-lg w-full">
                  Sign in to Propose Exchange →
                </Link>
              )
            ) : (
              <Button variant="outline" size="lg" disabled className="w-full">
                Unavailable ({listing.status})
              </Button>
            )}

            {member && !isOwner ? (
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void toggleSave()}
                  disabled={saving}
                >
                  {listing.isSaved ? '♥ Saved' : '♡ Save'}
                </Button>
                <Link
                  href={`/report?targetType=LISTING&targetId=${listing.id}`}
                  className="btn btn-ghost btn-sm"
                >
                  Report
                </Link>
              </div>
            ) : null}
          </Card>

          <Link
            href={`/members/${listing.owner.id}`}
            className="eth-card eth-card-pad flex items-center gap-3.5"
          >
            <span className="avatar">{ownerInitials}</span>
            <div>
              <div className="text-sm font-bold">{listing.owner.displayName}</div>
              <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                {[listing.owner.area, listing.owner.city].filter(Boolean).join(', ') ||
                  'Ethiopia'}{' '}
                · Joined {new Date(listing.owner.memberSince).toLocaleDateString()}
              </div>
            </div>
          </Link>
        </div>
      </div>

      {/* Advisory Match Suggestions */}
      {suggestions.length > 0 ? (
        <section className="space-y-4">
          <div>
            <h2 className="section-title">Advisory Match Suggestions</h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--ink-muted)' }}>
              Based on category, city, and keyword overlap. Suggestions are advisory—not a guaranteed match.
            </p>
          </div>
          <div className="listing-grid">
            {suggestions.slice(0, 4).map((s) => (
              <ListingCard key={s.id} listing={s} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
