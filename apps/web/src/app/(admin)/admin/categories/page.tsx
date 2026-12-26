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
  StatusBadge,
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
      <h1 className="text-2xl font-extrabold tracking-tight">Categories</h1>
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
            className="mono"
            placeholder="slug-lowercase-dashes"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
          />
          <Button type="submit" variant="accent">
            Add Category
          </Button>
        </form>
      </Card>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Slug</th>
              <th>Status</th>
              <th>Items</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td className="font-semibold">{cat.name}</td>
                <td className="mono text-xs">{cat.slug}</td>
                <td>
                  <StatusBadge
                    status={cat.isProhibited ? 'HIDDEN' : cat.isActive ? 'ACTIVE' : 'ARCHIVED'}
                  />
                </td>
                <td className="mono">{cat._count.listings}</td>
                <td>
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
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
