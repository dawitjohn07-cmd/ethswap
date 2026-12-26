'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  formatEtbMinor,
  LISTING_CONDITION_LABELS,
  ListingCondition,
} from '@ethswap/domain-types';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import { StatusBadge } from '@/components/ui/primitives';
import { ListingImageOrArt } from '@/components/listings/studio-artwork';

export interface ListingSummary {
  id: string;
  title: string;
  condition: ListingCondition;
  city: string;
  area: string;
  lookingFor: string;
  estimatedValueMinor: number | null;
  status: string;
  publishedAt?: string | null;
  isSaved?: boolean;
  category?: { id: string; name: string; slug: string };
  coverImage?: { url: string; altText?: string | null } | null;
}

export function ListingCard({ listing }: { listing: ListingSummary }) {
  const { member } = useAuth();
  const router = useRouter();
  const [saved, setSaved] = useState(Boolean(listing.isSaved));
  const [saving, setSaving] = useState(false);

  const handleToggleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!member) {
      router.push('/login');
      return;
    }
    setSaving(true);
    try {
      if (saved) {
        await apiRequest(`/listings/${listing.id}/saved`, { method: 'DELETE' });
        setSaved(false);
      } else {
        await apiRequest(`/listings/${listing.id}/saved`, { method: 'POST' });
        setSaved(true);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="listing-card">
      <Link href={`/listings/${listing.id}`} className="listing-media">
        <ListingImageOrArt
          url={listing.coverImage?.url}
          alt={listing.coverImage?.altText || listing.title}
          categorySlug={listing.category?.slug}
        />
        <div className="listing-overlay-top">
          <StatusBadge status={listing.status} glass />
          <button
            type="button"
            className={`save-fab ${saved ? 'saved' : ''}`}
            onClick={(e) => void handleToggleSave(e)}
            disabled={saving}
            aria-label={saved ? 'Remove from saved listings' : 'Save listing'}
          >
            {saved ? '♥' : '♡'}
          </button>
        </div>
      </Link>

      <div className="listing-body">
        <div className="listing-meta">
          <span>{LISTING_CONDITION_LABELS[listing.condition] ?? listing.condition}</span>
          <span>{listing.area || listing.city}</span>
        </div>

        <Link href={`/listings/${listing.id}`} className="listing-title">
          {listing.title}
        </Link>

        <div className="listing-wants" title={`Looking for: ${listing.lookingFor}`}>
          ⇄ {listing.lookingFor}
        </div>

        <div className="listing-footer">
          <span className="listing-price">
            {listing.estimatedValueMinor !== null && listing.estimatedValueMinor !== undefined
              ? formatEtbMinor(listing.estimatedValueMinor)
              : 'No estimate'}
          </span>
          <span style={{ color: 'var(--ink-muted)', fontSize: '11.5px' }}>
            {listing.estimatedValueMinor !== null && listing.estimatedValueMinor !== undefined
              ? "Owner's est."
              : listing.category?.name?.split('&')[0]?.trim() ?? 'Item'}
          </span>
        </div>
      </div>
    </article>
  );
}
