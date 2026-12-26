'use client';

import React from 'react';
import Link from 'next/link';
import { MapPin, Package } from 'lucide-react';
import {
  formatEtbMinor,
  LISTING_CONDITION_LABELS,
  ListingCondition,
} from '@ethswap/domain-types';
import { StatusBadge } from '@/components/ui/primitives';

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
  category?: { id: string; name: string; slug: string };
  coverImage?: { url: string; altText?: string | null } | null;
}

export function ListingCard({ listing }: { listing: ListingSummary }) {
  return (
    <Link
      href={`/listings/${listing.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-emerald-300 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full bg-slate-100">
        {listing.coverImage?.url ? (
          <img
            src={listing.coverImage.url}
            alt={listing.coverImage.altText || listing.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center text-slate-400">
            <Package className="h-10 w-10" aria-hidden="true" />
            <span className="mt-1 text-xs">No photo</span>
          </div>
        )}
        <div className="absolute left-2.5 top-2.5">
          <StatusBadge status={listing.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span>{listing.category?.name ?? 'General'}</span>
          <span>
            {LISTING_CONDITION_LABELS[listing.condition] ?? listing.condition}
          </span>
        </div>

        <h3 className="mt-1 line-clamp-1 text-base font-semibold text-slate-900 group-hover:text-emerald-800">
          {listing.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">
          <span className="font-semibold text-slate-700">Looking for: </span>
          {listing.lookingFor}
        </p>

        <div className="mt-auto flex items-center justify-between pt-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {listing.city}, {listing.area}
          </span>
          {listing.estimatedValueMinor !== null &&
          listing.estimatedValueMinor !== undefined ? (
            <span className="text-slate-700">
              Owner&apos;s estimate: {formatEtbMinor(listing.estimatedValueMinor)}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
