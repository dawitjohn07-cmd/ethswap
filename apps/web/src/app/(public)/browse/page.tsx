'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  formatEtbMinor,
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
  StatusBadge,
} from '@/components/ui/primitives';
import { ListingCard, ListingSummary } from '@/components/listings/listing-card';
import { ListingImageOrArt } from '@/components/listings/studio-artwork';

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
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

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

  const resetAll = () => {
    setQ('');
    setCategory('');
    setCondition('');
    setCity('');
    setSort('newest');
    setPage(1);
    router.replace('/browse');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Marketplace</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
            <span className="mono">{meta?.total ?? listings.length}</span> active
            listings available for structured swap
          </p>
        </div>

        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
          >
            Grid
          </button>
          <button
            type="button"
            className={`tab-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            List
          </button>
        </div>
      </div>

      <div className="browse-layout">
        <aside className="filter-panel">
          <div className="flex items-center justify-between">
            <strong className="text-xs font-bold uppercase tracking-wider">Filters</strong>
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetAll}>
              Clear All
            </button>
          </div>

          <form onSubmit={applyFilters} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                Keyword
              </label>
              <Input
                placeholder="Search title, brand, wants..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                Category
              </label>
              <select
                aria-label="Filter by category"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className="eth-select"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                Condition
              </label>
              <div className="chip-row">
                <button
                  type="button"
                  className={`chip ${!condition ? 'active' : ''}`}
                  onClick={() => {
                    setCondition('');
                    setPage(1);
                  }}
                >
                  Any
                </button>
                {LISTING_CONDITIONS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`chip ${condition === c ? 'active' : ''}`}
                    onClick={() => {
                      setCondition(c);
                      setPage(1);
                    }}
                  >
                    {LISTING_CONDITION_LABELS[c]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                City
              </label>
              <Input
                placeholder="e.g. Addis Ababa"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                Sort By
              </label>
              <select
                aria-label="Sort listings"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="eth-select"
              >
                <option value="newest">Newest First</option>
                <option value="updated">Recently Updated</option>
              </select>
            </div>

            <Button type="submit" variant="primary" className="w-full">
              Apply Filters
            </Button>
          </form>
        </aside>

        <div>
          {loading ? (
            <LoadingState label="Searching listings..." />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void fetchListings()} />
          ) : listings.length === 0 ? (
            <EmptyState
              title="No matching listings found"
              description="Try broadening your search keywords or clearing some filters."
              action={
                <Button variant="outline" onClick={resetAll}>
                  Reset Filters
                </Button>
              }
            />
          ) : (
            <>
              {viewMode === 'grid' ? (
                <div
                  className="listing-grid"
                  style={{
                    gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                  }}
                >
                  {listings.map((item) => (
                    <ListingCard key={item.id} listing={item} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {listings.map((item) => (
                    <Link
                      key={item.id}
                      href={`/listings/${item.id}`}
                      className="listing-row"
                    >
                      <div className="aspect-[4/3] overflow-hidden rounded-lg">
                        <ListingImageOrArt
                          url={item.coverImage?.url}
                          alt={item.title}
                          categorySlug={item.category?.slug}
                        />
                      </div>
                      <div>
                        <div className="mb-1 flex items-center gap-2">
                          <StatusBadge status={item.status} />
                          <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                            {LISTING_CONDITION_LABELS[item.condition] ?? item.condition} ·{' '}
                            {item.area || item.city}
                          </span>
                        </div>
                        <div className="text-base font-bold">{item.title}</div>
                        <div
                          className="mt-1 text-xs"
                          style={{ color: 'var(--ink-secondary)' }}
                        >
                          ⇄ Wants: {item.lookingFor}
                        </div>
                      </div>
                      <div className="mono text-sm font-bold">
                        {item.estimatedValueMinor !== null &&
                        item.estimatedValueMinor !== undefined
                          ? formatEtbMinor(item.estimatedValueMinor)
                          : 'No estimate'}
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {meta && meta.totalPages > 1 ? (
                <div className="flex items-center justify-center gap-3 pt-6">
                  <Button
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <span className="mono text-xs" style={{ color: 'var(--ink-muted)' }}>
                    Page {meta.page} / {meta.totalPages}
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
      </div>
    </div>
  );
}

export default function BrowsePage() {
  return (
    <Suspense fallback={<LoadingState label="Loading marketplace..." />}>
      <BrowseContent />
    </Suspense>
  );
}
