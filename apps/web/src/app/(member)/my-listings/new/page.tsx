'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  LISTING_CONDITION_LABELS,
  LISTING_CONDITIONS,
  parseEtbToMinor,
} from '@ethswap/domain-types';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Button,
  Card,
  ErrorState,
  Input,
  LoadingState,
  PermissionDeniedState,
  Textarea,
} from '@/components/ui/primitives';

interface CategoryItem {
  id: string;
  name: string;
}

export default function CreateListingPage() {
  const router = useRouter();
  const { member, loading } = useAuth();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [condition, setCondition] = useState<string>('GOOD');
  const [description, setDescription] = useState('');
  const [lookingFor, setLookingFor] = useState('');
  const [city, setCity] = useState('Addis Ababa');
  const [area, setArea] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [accessories, setAccessories] = useState('');
  const [defects, setDefects] = useState('');
  const [estimatedValueEtb, setEstimatedValueEtb] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<CategoryItem[]>('/categories')
      .then((res) => {
        setCategories(res.data);
        if (res.data[0]) setCategoryId(res.data[0].id);
      })
      .catch(() => undefined);
  }, []);

  if (loading) return <LoadingState />;
  if (!member) return <PermissionDeniedState message="Sign in to create a listing." />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      let estimatedValueMinor: number | null = null;
      if (estimatedValueEtb.trim()) {
        estimatedValueMinor = parseEtbToMinor(estimatedValueEtb);
      }

      const res = await apiRequest<{ id: string }>('/listings', {
        method: 'POST',
        body: JSON.stringify({
          categoryId,
          title,
          condition,
          description,
          lookingFor,
          city,
          area,
          brand: brand || null,
          model: model || null,
          accessories: accessories || null,
          defects: defects || null,
          estimatedValueMinor,
        }),
      });
      router.push(`/my-listings/${res.data.id}/edit`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save draft.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Create a Listing</h1>
        <p className="mt-1 text-sm text-slate-600">
          Save your item as a draft first, add at least one photo, then publish it to the catalogue.
        </p>
      </div>

      <Card>
        {error ? <div className="mb-4"><ErrorState message={error} /></div> : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-slate-700">
              Item Title *
            </label>
            <Input
              id="title"
              required
              minLength={4}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. ThinkPad X1 Carbon Gen 9"
              className="mt-1"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="categoryId" className="block text-sm font-medium text-slate-700">
                Category *
              </label>
              <select
                id="categoryId"
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="condition" className="block text-sm font-medium text-slate-700">
                Condition *
              </label>
              <select
                id="condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {LISTING_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {LISTING_CONDITION_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-slate-700">
              Description & Disclosed Defects *
            </label>
            <Textarea
              id="description"
              required
              minLength={15}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe item condition, usage history, and any defects or missing accessories..."
              className="mt-1"
            />
          </div>

          <div>
            <label htmlFor="lookingFor" className="block text-sm font-medium text-slate-700">
              What are you looking for in return? *
            </label>
            <Textarea
              id="lookingFor"
              required
              minLength={3}
              rows={2}
              value={lookingFor}
              onChange={(e) => setLookingFor(e.target.value)}
              placeholder="e.g. Mirrorless camera, iPad, or studio headphones"
              className="mt-1"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="city" className="block text-sm font-medium text-slate-700">
                City *
              </label>
              <Input
                id="city"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <label htmlFor="area" className="block text-sm font-medium text-slate-700">
                Sub-city / Area *
              </label>
              <Input
                id="area"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Bole, Yeka, Kirkos"
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="brand" className="block text-sm font-medium text-slate-700">
                Brand (optional)
              </label>
              <Input id="brand" value={brand} onChange={(e) => setBrand(e.target.value)} className="mt-1" />
            </div>
            <div>
              <label htmlFor="model" className="block text-sm font-medium text-slate-700">
                Model (optional)
              </label>
              <Input id="model" value={model} onChange={(e) => setModel(e.target.value)} className="mt-1" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="accessories" className="block text-sm font-medium text-slate-700">
                Accessories included (optional)
              </label>
              <Input
                id="accessories"
                value={accessories}
                onChange={(e) => setAccessories(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <label htmlFor="estimatedValueEtb" className="block text-sm font-medium text-slate-700">
                Owner&apos;s estimate in ETB (optional)
              </label>
              <Input
                id="estimatedValueEtb"
                value={estimatedValueEtb}
                onChange={(e) => setEstimatedValueEtb(e.target.value)}
                placeholder="e.g. 25000"
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <label htmlFor="defects" className="block text-sm font-medium text-slate-700">
              Specific defects (optional)
            </label>
            <Input id="defects" value={defects} onChange={(e) => setDefects(e.target.value)} className="mt-1" />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving Draft...' : 'Save Draft & Add Photos'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
