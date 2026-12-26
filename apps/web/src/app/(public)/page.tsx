'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Search, ShieldCheck, Repeat } from 'lucide-react';
import { TRUST_AND_SAFETY_NOTICE } from '@ethswap/domain-types';
import { apiRequest } from '@/lib/api/client';
import { Button, Card, EmptyState, LoadingState } from '@/components/ui/primitives';
import { ListingCard, ListingSummary } from '@/components/listings/listing-card';

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  _count?: { listings: number };
}

export default function LandingPage() {
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<ListingSummary[]>('/listings?limit=8'),
      apiRequest<CategoryItem[]>('/categories'),
    ])
      .then(([listingsRes, catRes]) => {
        setListings(listingsRes.data);
        setCategories(catRes.data);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="rounded-2xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 px-6 py-12 text-white sm:px-10 sm:py-16">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-emerald-100">
            <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
            Structured Item-for-Item Exchange in Ethiopia
          </p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
            Trade what you have for what you actually need.
          </h1>
          <p className="mt-4 text-base text-emerald-100 sm:text-lg">
            List your item, describe what you are looking for, negotiate clear proposals
            with optional ETB cash balancing, and confirm handover safely in person.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/browse">
              <Button size="lg" className="bg-white text-emerald-900 hover:bg-emerald-50">
                <Search className="h-4 w-4" aria-hidden="true" />
                Browse Active Listings
              </Button>
            </Link>
            <Link href="/my-listings/new">
              <Button
                size="lg"
                variant="outline"
                className="border-emerald-300/40 bg-transparent text-white hover:bg-white/10"
              >
                List an Item
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-it-works-heading">
        <h2 id="how-it-works-heading" className="text-xl font-bold text-slate-900">
          How EthSwap Works
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {[
            {
              step: '1. List & Declare Intent',
              body: 'Publish an item you own with honest condition notes, photos, city/area, and what you are looking for in return.',
            },
            {
              step: '2. Propose & Negotiate Terms',
              body: 'Offer one of your active listings against another member’s item, with optional ETB cash difference and clear payer direction.',
            },
            {
              step: '3. Reserve, Meet & Confirm',
              body: 'Accepting reserves both listings atomically. Coordinate handover in a safe public place; both participants confirm completion.',
            },
          ].map((item) => (
            <Card key={item.step}>
              <h3 className="text-base font-semibold text-emerald-900">{item.step}</h3>
              <p className="mt-2 text-sm text-slate-600">{item.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 ? (
        <section aria-labelledby="categories-heading">
          <div className="flex items-center justify-between">
            <h2 id="categories-heading" className="text-xl font-bold text-slate-900">
              Browse by Category
            </h2>
            <Link
              href="/browse"
              className="text-sm font-medium text-emerald-700 hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/browse?category=${encodeURIComponent(cat.slug)}`}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-emerald-400 hover:text-emerald-800"
              >
                {cat.name}
                {cat._count ? (
                  <span className="ml-1.5 text-xs text-slate-400">
                    ({cat._count.listings})
                  </span>
                ) : null}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Recent Listings */}
      <section aria-labelledby="recent-listings-heading">
        <div className="flex items-center justify-between">
          <h2 id="recent-listings-heading" className="text-xl font-bold text-slate-900">
            Recent Active Listings
          </h2>
          <Link
            href="/browse"
            className="text-sm font-medium text-emerald-700 hover:underline"
          >
            Explore catalogue
          </Link>
        </div>
        <div className="mt-4">
          {loading ? (
            <LoadingState label="Loading recent listings..." />
          ) : listings.length === 0 ? (
            <EmptyState
              title="No active listings yet"
              description="Be the first member to publish an item for exchange."
              action={
                <Link href="/my-listings/new">
                  <Button>Create a Listing</Button>
                </Link>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {listings.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Trust & Safety */}
      <section className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-emerald-950">
              Trust & Safe In-Person Handover
            </h2>
            <p className="mt-1 text-sm text-emerald-900">{TRUST_AND_SAFETY_NOTICE}</p>
            <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-emerald-800">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                No online checkout or escrow
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Both participants confirm completion
              </span>
              <Link href="/safety" className="underline">
                Read full safety guide
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
