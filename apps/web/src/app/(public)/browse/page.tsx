'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  LISTING_CONDITION_LABELS,
  LISTING_CONDITIONS,
} from '@ethswap/domain-types';
import { PaginationMeta } from '@ethswap/contracts';
import { apiRequest } from '@/lib/api/client';
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
} from '@/components/ui/primitives';
import { ListingCard, ListingSummary } from '@/components/listings/listing-card';

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
}

function BrowseContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [q, setQ] = useState(searchParams.get('q') ?? '');
  const [category, setCategory] = useState(searchParams.get('category') ?? '');
  const [condition, setCondition] = useState(searchParams.get('condition') ?? '');
  const [city, setCity] = useState(searchParams.get('city') ?? '');
  const [sort, setSort] = useState(searchParams.get('sort') ?? 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page') ?? '1') || 1);

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<CategoryItem[]>('/categories')
      .then((res) => setCategories(res.data))
      .catch(() => undefined);
  }, []);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (category) params.set('category', category);
      if (condition) params.set('condition', condition);
      if (city.trim()) params.set('city', city.trim());
      if (sort) params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '16');

      const res = await apiRequest<ListingSummary[]>(`/listings?${params.toString()}`);
      setListings(res.data);
      setMeta(res.meta ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load listings.');
    } finally {
      setLoading(false);
    }
  }, [q, category, condition, city, sort, page]);

  useEffect(() => {
    void fetchListings();
  }, [fetchListings]);

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (category) params.set('category', category);
    if (condition) params.set('condition', condition);
    if (city.trim()) params.set('city', city.trim());
    if (sort) params.set('sort', sort);
    router.replace(`/browse?${params.toString()}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Browse Active Listings</h1>
        <p className="mt-1 text-sm text-slate-600">
          {meta ? `${meta.total} active item(s) available for exchange` : 'Discover items ready for exchange.'}
        </p>
      </div>

      <form
        onSubmit={applyFilters}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6"
      >
        <Input
          placeholder="Keyword (title, brand, looking for...)"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="lg:col-span-2"
        />
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by condition"
          value={condition}
          onChange={(e) => {
            setCondition(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">Any Condition</option>
          {LISTING_CONDITIONS.map((c) => (
            <option key={c} value={c}>
              {LISTING_CONDITION_LABELS[c]}
            </option>
          ))}
        </select>

        <Input
          placeholder="City (e.g. Addis Ababa)"
          value={city}
          onChange={(e) => setCity(e.target.value)}
        />

        <div className="flex gap-2">
          <select
            aria-label="Sort listings"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
          >
            <option value="newest">Newest</option>
            <option value="updated">Recently Updated</option>
          </select>
          <Button type="submit">Filter</Button>
        </div>
      </form>

      {loading ? (
        <LoadingState label="Searching listings..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void fetchListings()} />
      ) : listings.length === 0 ? (
        <EmptyState
          title="No matching listings found"
          description="Try broadening your search keywords or clearing some filters."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQ('');
                setCategory('');
                setCondition('');
                setCity('');
                setPage(1);
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {listings.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>

          {meta && meta.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-3 pt-4">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="text-sm text-slate-600">
                Page {meta.page} of {meta.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={!meta.hasNext}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

export default function BrowsePage() {
  return (
    <Suspense fallback={<LoadingState label="Loading search..." />}>
      <BrowseContent />
    </Suspense>
  );
}
