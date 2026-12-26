'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Button,
  Card,
  EmptyState,
  LoadingState,
  PermissionDeniedState,
  StatusBadge,
} from '@/components/ui/primitives';

interface OwnedListing {
  id: string;
  title: string;
  status: string;
  city: string;
  area: string;
  lookingFor: string;
  viewCount: number;
  category: { name: string };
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
        <h1 className="text-2xl font-bold text-slate-900">My Listings</h1>
        <Link href="/my-listings/new">
          <Button>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Listing
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <Button
            key={tab || 'ALL'}
            size="sm"
            variant={statusFilter === tab ? 'primary' : 'outline'}
            onClick={() => setStatusFilter(tab)}
          >
            {tab || 'All'}
          </Button>
        ))}
      </div>

      {loading ? (
        <LoadingState label="Loading your listings..." />
      ) : listings.length === 0 ? (
        <EmptyState
          title="No listings in this view"
          description="Create a listing to start receiving exchange proposals."
          action={
            <Link href="/my-listings/new">
              <Button>Create Listing</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {listings.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">{item.category.name}</span>
                  <StatusBadge status={item.status} />
                </div>
                <h2 className="mt-1 text-base font-semibold text-slate-900">{item.title}</h2>
                <p className="mt-1 text-xs text-slate-600">Looking for: {item.lookingFor}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {item.city}, {item.area} · {item.viewCount} views
                </p>
              </div>
              <div className="flex gap-2">
                <Link href={`/listings/${item.id}`}>
                  <Button size="sm" variant="outline">View</Button>
                </Link>
                <Link href={`/my-listings/${item.id}/edit`}>
                  <Button size="sm" variant="secondary">Edit / Manage</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
