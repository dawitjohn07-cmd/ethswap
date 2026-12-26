'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Button,
  EmptyState,
  LoadingState,
  PermissionDeniedState,
} from '@/components/ui/primitives';
import { ListingCard, ListingSummary } from '@/components/listings/listing-card';

export default function SavedListingsPage() {
  const { member, loading: authLoading } = useAuth();
  const [items, setItems] = useState<Array<{ savedAt: string; listing: ListingSummary }>>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!member) return;
    setLoading(true);
    try {
      const res = await apiRequest<Array<{ savedAt: string; listing: ListingSummary }>>(
        '/listings/saved',
      );
      setItems(res.data);
    } finally {
      setLoading(false);
    }
  }, [member]);

  useEffect(() => {
    void load();
  }, [load]);

  if (authLoading) return <LoadingState />;
  if (!member) return <PermissionDeniedState message="Sign in to view saved listings." />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Saved Listings</h1>
      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState
          title="No saved listings yet"
          description="Save items while browsing so you can easily compare and propose exchanges later."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(({ listing }) => (
            <div key={listing.id} className="space-y-2">
              <ListingCard listing={listing} />
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() =>
                  void apiRequest(`/listings/${listing.id}/saved`, {
                    method: 'DELETE',
                  }).then(load)
                }
              >
                Remove from Saved
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
