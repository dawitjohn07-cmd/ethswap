'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiRequest } from '@/lib/api/client';
import { Card, EmptyState, ErrorState, LoadingState } from '@/components/ui/primitives';
import { ListingCard, ListingSummary } from '@/components/listings/listing-card';

interface PublicProfileResponse {
  profile: {
    id: string;
    displayName: string;
    city: string | null;
    area: string | null;
    bio: string | null;
    memberSince: string;
  };
  activeListings: ListingSummary[];
}

export default function PublicMemberProfilePage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<PublicProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    apiRequest<PublicProfileResponse>(`/members/${params.id}`)
      .then((res) => setData(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Profile not found.'))
      .finally(() => setLoading(false));
  }, [params?.id]);

  if (loading) return <LoadingState label="Loading member profile..." />;
  if (error || !data) return <ErrorState message={error ?? 'Profile not found.'} />;

  const initials = data.profile.displayName
    .split(/\s+/)
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-8">
      <Card className="flex flex-wrap items-center gap-5">
        <span className="avatar avatar-lg">{initials}</span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {data.profile.displayName}
          </h1>
          <div className="mt-1 text-xs" style={{ color: 'var(--ink-muted)' }}>
            {[data.profile.area, data.profile.city].filter(Boolean).join(', ') || 'Ethiopia'}{' '}
            · Joined {new Date(data.profile.memberSince).toLocaleDateString()}
          </div>
          {data.profile.bio ? (
            <p className="mt-2 max-w-2xl text-sm" style={{ color: 'var(--ink-secondary)' }}>
              {data.profile.bio}
            </p>
          ) : null}
        </div>
      </Card>

      <section className="space-y-4">
        <h2 className="section-title">
          Active Listings ({data.activeListings.length})
        </h2>
        {data.activeListings.length === 0 ? (
          <EmptyState
            title="No active listings"
            description="This member currently has no active items available for exchange."
          />
        ) : (
          <div className="listing-grid">
            {data.activeListings.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
