'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckSquare } from 'lucide-react';
import { formatEtbMinor, TRUST_AND_SAFETY_NOTICE } from '@ethswap/domain-types';
import { apiRequest } from '@/lib/api/client';
import { EmptyState, LoadingState } from '@/components/ui/primitives';
import { ListingCard, ListingSummary } from '@/components/listings/listing-card';
import { ListingImageOrArt } from '@/components/listings/studio-artwork';

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  _count?: { listings: number };
}

export default function LandingPage() {
  const router = useRouter();
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [totalListings, setTotalListings] = useState<number>(0);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [heroSearch, setHeroSearch] = useState('');
  const [pairIdx, setPairIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<ListingSummary[]>('/listings?limit=8'),
      apiRequest<CategoryItem[]>('/categories'),
    ])
      .then(([listingsRes, catRes]) => {
        setListings(listingsRes.data);
        setTotalListings(listingsRes.meta?.total ?? listingsRes.data.length);
        setCategories(catRes.data);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  // Build real showcase pairs from live active listings returned by the API
  const pairs: Array<[ListingSummary, ListingSummary]> = [];
  for (let i = 0; i + 1 < listings.length && pairs.length < 3; i += 2) {
    pairs.push([listings[i], listings[i + 1]]);
  }
  const activePair = pairs.length > 0 ? pairs[pairIdx % pairs.length] : null;

  const estA = activePair?.[0].estimatedValueMinor ?? 0;
  const estB = activePair?.[1].estimatedValueMinor ?? 0;
  const totalEst = estA + estB || 1;
  const diffEst = Math.abs(estA - estB);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    router.push(q ? `/browse?q=${encodeURIComponent(q)}` : '/browse');
  };

  return (
    <div className="view-enter">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="eth-container hero-grid">
          <div>
            <span className="badge badge-accent">
              ETHIOPIA · STRUCTURED ITEM EXCHANGE
            </span>
            <h1 className="hero-title">
              Exchange what you own for{' '}
              <span className="serif-italic">what moves you forward.</span>
            </h1>
            <p className="hero-subtitle">
              A gallery-grade barter marketplace built for Addis Ababa and beyond.
              Negotiate transparent item-for-item trades, balance optional ETB
              differences, and confirm handovers in person.
            </p>

            <form className="hero-search" onSubmit={handleHeroSearch}>
              <input
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="Search laptops, cameras, bikes, furniture..."
                aria-label="Search marketplace"
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Explore →
              </button>
            </form>

            <div className="chip-row mb-6">
              {['Bole', 'Piassa', 'Yeka', 'CMC', 'Kazanchis'].map((area) => (
                <button
                  key={area}
                  type="button"
                  className="chip"
                  onClick={() => router.push(`/browse?q=${encodeURIComponent(area)}`)}
                >
                  {area}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link href="/browse" className="btn btn-accent btn-lg">
                Explore Marketplace →
              </Link>
              <Link href="/my-listings/new" className="btn btn-outline btn-lg">
                + List an Item
              </Link>
            </div>
          </div>

          {/* Live Swap Pair Showcase from real API listings */}
          {activePair ? (
            <div className="swap-showcase">
              <div className="flex items-center justify-between gap-3">
                <span
                  className="text-[11px] font-bold uppercase tracking-widest"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  Live Swap Pair Showcase
                </span>
                {pairs.length > 1 ? (
                  <div className="flex gap-1.5">
                    {pairs.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setPairIdx(i)}
                        style={{
                          width: '20px',
                          height: '6px',
                          borderRadius: '99px',
                          background:
                            i === pairIdx % pairs.length
                              ? 'var(--accent)'
                              : 'var(--border-strong)',
                        }}
                        aria-label={`Showcase pair ${i + 1}`}
                      />
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="swap-pair">
                <Link
                  href={`/listings/${activePair[0].id}`}
                  className="swap-mini-card"
                >
                  <div className="aspect-[4/3] overflow-hidden">
                    <ListingImageOrArt
                      url={activePair[0].coverImage?.url}
                      alt={activePair[0].title}
                      categorySlug={activePair[0].category?.slug}
                    />
                  </div>
                  <div className="swap-mini-meta">
                    <div className="swap-mini-title">{activePair[0].title}</div>
                    <div
                      className="mono mt-0.5 text-[11.5px]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {activePair[0].estimatedValueMinor !== null
                        ? formatEtbMinor(activePair[0].estimatedValueMinor)
                        : 'No estimate'}
                    </div>
                  </div>
                </Link>

                <div className="swap-node" aria-hidden="true">
                  ⇄
                </div>

                <Link
                  href={`/listings/${activePair[1].id}`}
                  className="swap-mini-card"
                >
                  <div className="aspect-[4/3] overflow-hidden">
                    <ListingImageOrArt
                      url={activePair[1].coverImage?.url}
                      alt={activePair[1].title}
                      categorySlug={activePair[1].category?.slug}
                    />
                  </div>
                  <div className="swap-mini-meta">
                    <div className="swap-mini-title">{activePair[1].title}</div>
                    <div
                      className="mono mt-0.5 text-[11.5px]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {activePair[1].estimatedValueMinor !== null
                        ? formatEtbMinor(activePair[1].estimatedValueMinor)
                        : 'No estimate'}
                    </div>
                  </div>
                </Link>
              </div>

              <div
                className="rounded-xl p-3.5"
                style={{ background: 'var(--bg-sunken)' }}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Value Parity Bar (Owner&apos;s estimates)</span>
                  <span className="mono" style={{ color: 'var(--accent)' }}>
                    {estA > 0 && estB > 0
                      ? diffEst > 0
                        ? `${formatEtbMinor(diffEst)} delta`
                        : 'Exact parity'
                      : 'Negotiable'}
                  </span>
                </div>
                <div className="parity-track">
                  <div
                    className="parity-a"
                    style={{
                      width: `${estA > 0 && estB > 0 ? Math.round((estA / totalEst) * 100) : 50}%`,
                    }}
                  />
                  <div
                    className="parity-b"
                    style={{
                      width: `${estA > 0 && estB > 0 ? Math.round((estB / totalEst) * 100) : 50}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>
                    Optional cash balancing in ETB
                  </span>
                  <Link
                    href={`/listings/${activePair[0].id}`}
                    className="text-xs font-bold"
                    style={{ color: 'var(--accent)' }}
                  >
                    Inspect Swap →
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="swap-showcase">
              <span
                className="text-[11px] font-bold uppercase tracking-widest"
                style={{ color: 'var(--ink-muted)' }}
              >
                Structured Exchange Ledger
              </span>
              <p className="mt-3 text-sm" style={{ color: 'var(--ink-secondary)' }}>
                Publish active listings to see live swap pairs and value parity previews here.
              </p>
              <Link href="/my-listings/new" className="btn btn-accent btn-sm mt-4">
                + Publish First Listing
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Stats Strip */}
      <section className="stats-strip">
        <div className="stat-cell">
          <div className="stat-num">{totalListings}</div>
          <div className="stat-lbl">Active Listings</div>
        </div>
        <div className="stat-cell">
          <div className="stat-num">{categories.length}</div>
          <div className="stat-lbl">Curated Categories</div>
        </div>
        <div className="stat-cell">
          <div className="stat-num">ETB</div>
          <div className="stat-lbl">Optional Cash Balancing</div>
        </div>
        <div className="stat-cell">
          <div className="stat-num">0%</div>
          <div className="stat-lbl">Platform Fee · In-Person</div>
        </div>
      </section>

      {/* How EthSwap Works */}
      <section className="eth-container pt-14" aria-labelledby="how-it-works-heading">
        <div className="section-head">
          <div>
            <span className="section-kicker">Structured Workflow</span>
            <h2 id="how-it-works-heading" className="section-title">
              How EthSwap Works
            </h2>
          </div>
        </div>
        <div className="bento-3">
          <div className="eth-card eth-card-pad">
            <span className="step-num">01 · LIST</span>
            <h3 className="mb-1.5 mt-2.5 text-base font-bold">Publish Your Item</h3>
            <p className="mb-3.5 text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Describe condition honestly, add photos, state what you want in return, and attach an optional owner&apos;s ETB estimate.
            </p>
            <div className="flex items-center gap-2">
              <span className="badge badge-slate">Draft</span>
              <span style={{ color: 'var(--ink-muted)' }}>→</span>
              <span className="badge badge-teal">Active</span>
            </div>
          </div>

          <div className="eth-card eth-card-pad">
            <span className="step-num">02 · NEGOTIATE</span>
            <h3 className="mb-1.5 mt-2.5 text-base font-bold">
              Structured Counter-Offers
            </h3>
            <p className="mb-3.5 text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Propose straight swaps or balance differences in exact ETB minor units with full versioned negotiation history.
            </p>
            <div
              className="mono rounded-lg px-2.5 py-1.5 text-xs"
              style={{ background: 'var(--bg-sunken)' }}
            >
              Item A ⇄ Item B + Optional ETB
            </div>
          </div>

          <div className="eth-card eth-card-pad">
            <span className="step-num">03 · CONFIRM</span>
            <h3 className="mb-1.5 mt-2.5 text-base font-bold">
              Dual-Confirmed Handover
            </h3>
            <p className="mb-3.5 text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Meet safely in person, inspect both items, and confirm completion to finalize the immutable exchange record.
            </p>
            <div className="flex items-center gap-2">
              <span className="badge badge-amber">1/2 Confirmed</span>
              <span style={{ color: 'var(--ink-muted)' }}>→</span>
              <span className="badge badge-teal">Exchanged</span>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Departments */}
      {categories.length > 0 ? (
        <section className="eth-container pt-14" aria-labelledby="categories-heading">
          <div className="section-head">
            <div>
              <span className="section-kicker">Browse By Category</span>
              <h2 id="categories-heading" className="section-title">
                Curated Departments
              </h2>
            </div>
            <Link href="/browse" className="btn btn-outline btn-sm">
              View all items →
            </Link>
          </div>
          <div className="cat-grid">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/browse?category=${encodeURIComponent(cat.slug)}`}
                className="cat-tile"
              >
                <div className="flex items-center justify-between">
                  <div className="cat-icon-box">
                    <CheckSquare className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span
                    className="cat-arrow transition-transform"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    →
                  </span>
                </div>
                <div>
                  <div className="text-sm font-bold">{cat.name}</div>
                  {cat._count ? (
                    <div
                      className="mono mt-0.5 text-xs"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {cat._count.listings} active
                    </div>
                  ) : null}
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Featured Marketplace Feed */}
      <section className="eth-container pt-14" aria-labelledby="recent-listings-heading">
        <div className="section-head">
          <div>
            <span className="section-kicker">Fresh Listings</span>
            <h2 id="recent-listings-heading" className="section-title">
              Featured Marketplace Feed
            </h2>
          </div>
          <Link href="/browse" className="btn btn-outline btn-sm">
            All {totalListings} listings →
          </Link>
        </div>

        {loading ? (
          <LoadingState label="Loading active listings..." />
        ) : listings.length === 0 ? (
          <EmptyState
            title="No active listings yet"
            description="Be the first member to publish an item for structured exchange."
            action={
              <Link href="/my-listings/new" className="btn btn-accent">
                Create a Listing
              </Link>
            }
          />
        ) : (
          <div className="listing-grid">
            {listings.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        )}
      </section>

      {/* Dark Obsidian Trust Band */}
      <section className="eth-container pt-14">
        <div className="trust-band">
          <span className="badge badge-accent mb-3.5">TRUST &amp; SAFETY</span>
          <h2 className="mb-3 max-w-2xl text-2xl font-extrabold tracking-tight sm:text-4xl">
            Transparent exchanges built on{' '}
            <span className="serif-italic" style={{ color: '#E46444' }}>
              in-person verification.
            </span>
          </h2>
          <p
            className="mb-6 max-w-3xl text-sm leading-relaxed"
            style={{ color: '#A1A6B3' }}
          >
            {TRUST_AND_SAFETY_NOTICE}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/safety" className="btn btn-accent">
              Read Safety Guide →
            </Link>
            <Link
              href="/prohibited-items"
              className="btn btn-outline"
              style={{
                background: 'transparent',
                color: '#fff',
                borderColor: 'rgba(255,255,255,0.22)',
              }}
            >
              Prohibited Items
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
