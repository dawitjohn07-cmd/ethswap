'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { MapPin, User } from 'lucide-react';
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

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
            <User className="h-8 w-8" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {data.profile.displayName}
            </h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {[data.profile.city, data.profile.area].filter(Boolean).join(', ') || 'Ethiopia'}
              {' · '}Member since {new Date(data.profile.memberSince).toLocaleDateString()}
            </p>
            {data.profile.bio ? (
              <p className="mt-2 max-w-2xl text-sm text-slate-700">{data.profile.bio}</p>
            ) : null}
          </div>
        </div>
      </Card>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Public Active Listings ({data.activeListings.length})
        </h2>
        {data.activeListings.length === 0 ? (
          <EmptyState
            title="No active listings"
            description="This member currently has no active items available for exchange."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.activeListings.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
