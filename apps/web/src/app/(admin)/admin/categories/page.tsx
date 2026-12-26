'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Button,
  Card,
  ErrorState,
  Input,
  LoadingState,
  PermissionDeniedState,
} from '@/components/ui/primitives';

interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  isProhibited: boolean;
  sortOrder: number;
  _count: { listings: number };
}

export default function AdminCategoriesPage() {
  const { member, loading: authLoading } = useAuth();
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isAdmin = member?.role === 'ADMIN';

  const load = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<AdminCategory[]>('/admin/categories');
      setCategories(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void load();
  }, [load]);

  if (authLoading || loading) return <LoadingState />;
  if (!isAdmin) return <PermissionDeniedState message="Administrator access required." />;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name, slug, sortOrder: categories.length + 1 }),
      });
      setName('');
      setSlug('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create category.');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Category Management</h1>
      {error ? <ErrorState message={error} /> : null}

      <Card>
        <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-3">
          <Input
            required
            placeholder="Category Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            required
            placeholder="slug-lowercase-dashes"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
          />
          <Button type="submit">Add Category</Button>
        </form>
      </Card>

      <div className="space-y-2">
        {categories.map((cat) => (
          <Card key={cat.id} className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-900">{cat.name}</p>
              <p className="text-xs text-slate-500">
                /{cat.slug} · {cat._count.listings} listing(s) ·{' '}
                {cat.isProhibited ? 'Prohibited' : cat.isActive ? 'Active' : 'Disabled'}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void apiRequest(`/admin/categories/${cat.id}`, {
                  method: 'PATCH',
                  body: JSON.stringify({ isActive: !cat.isActive }),
                }).then(load)
              }
            >
              {cat.isActive ? 'Disable' : 'Enable'}
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
