'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatEtbMinor } from '@ethswap/domain-types';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  EmptyState,
  LoadingState,
  PermissionDeniedState,
  StatusBadge,
} from '@/components/ui/primitives';
import { ListingImageOrArt } from '@/components/listings/studio-artwork';

interface OwnedListing {
  id: string;
  title: string;
  status: string;
  city: string;
  area: string;
  lookingFor: string;
  estimatedValueMinor: number | null;
  viewCount: number;
  category: { name: string; slug?: string };
  images?: Array<{ url: string; altText?: string | null }>;
}

export default function MyListingsPage() {
  const { member, loading: authLoading } = useAuth();
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [listings, setListings] = useState<OwnedListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!member) return;
    setLoading(true);
    const qs = statusFilter ? `?status=${statusFilter}` : '';
    apiRequest<OwnedListing[]>(`/listings/mine${qs}`)
      .then((res) => setListings(res.data))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [member, statusFilter]);

  if (authLoading) return <LoadingState />;
  if (!member) return <PermissionDeniedState message="Sign in to view your listings." />;

  const tabs = ['', 'ACTIVE', 'DRAFT', 'RESERVED', 'EXCHANGED', 'ARCHIVED', 'HIDDEN'];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight">My Listings</h1>
        <Link href="/my-listings/new" className="btn btn-accent btn-sm">
          + Create Listing
        </Link>
      </div>

      <div className="tabs">
        {tabs.map((tab) => (
          <button
            key={tab || 'ALL'}
            type="button"
            className={`tab-btn ${statusFilter === tab ? 'active' : ''}`}
            onClick={() => setStatusFilter(tab)}
          >
            {tab || 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState label="Loading your listings..." />
      ) : listings.length === 0 ? (
        <EmptyState
          title="No listings in this view"
          description="Create a listing to start receiving structured exchange proposals."
          action={
            <Link href="/my-listings/new" className="btn btn-accent">
              Create Listing
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {listings.map((item) => (
            <div key={item.id} className="listing-row">
              <div className="aspect-[4/3] overflow-hidden rounded-lg">
                <ListingImageOrArt
                  url={item.images?.[0]?.url}
                  alt={item.title}
                  categorySlug={item.category.slug}
                />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={item.status} />
                  <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                    {item.category.name} · {item.area}, {item.city}
                  </span>
                </div>
                <div className="mt-1.5 text-base font-bold">{item.title}</div>
                <div className="mono mt-0.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
                  {item.estimatedValueMinor !== null
                    ? `${formatEtbMinor(item.estimatedValueMinor)} (Owner's est.)`
                    : 'No estimate'}{' '}
                  · {item.viewCount} views
                </div>
              </div>
              <div className="flex gap-2">
                <Link href={`/listings/${item.id}`} className="btn btn-outline btn-sm">
                  View
                </Link>
                <Link href={`/my-listings/${item.id}/edit`} className="btn btn-primary btn-sm">
                  Edit
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
