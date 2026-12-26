'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Trash2, Upload } from 'lucide-react';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import {
  Button,
  Card,
  ConfirmDialog,
  ErrorState,
  Input,
  LoadingState,
  PermissionDeniedState,
  StatusBadge,
  Textarea,
} from '@/components/ui/primitives';

interface EditableListing {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  lookingFor: string;
  city: string;
  area: string;
  status: string;
  images: Array<{ id: string; url: string; altText: string | null }>;
}

export default function EditListingPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { member, loading: authLoading } = useAuth();
  const [listing, setListing] = useState<EditableListing | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [lookingFor, setLookingFor] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const loadListing = useCallback(async () => {
    if (!params?.id) return;
    setLoading(true);
    try {
      const res = await apiRequest<EditableListing>(`/listings/${params.id}`);
      setListing(res.data);
      setTitle(res.data.title);
      setDescription(res.data.description);
      setLookingFor(res.data.lookingFor);
      setCity(res.data.city);
      setArea(res.data.area);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load listing.');
    } finally {
      setLoading(false);
    }
  }, [params?.id]);

  useEffect(() => {
    void loadListing();
  }, [loadListing]);

  if (authLoading || loading) return <LoadingState label="Loading listing editor..." />;
  if (!member || (listing && listing.ownerId !== member.id)) {
    return <PermissionDeniedState message="Only the listing owner can edit this listing." />;
  }
  if (!listing) return <ErrorState message={error ?? 'Listing not found.'} />;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiRequest(`/listings/${listing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ title, description, lookingFor, city, area }),
      });
      setNotice('Listing changes saved.');
      await loadListing();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update listing.');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest<{ uploadUrl: string }>(`/listings/${listing.id}/images/upload-url`, {
        method: 'POST',
        body: JSON.stringify({
          mimeType: file.type,
          sizeBytes: file.size,
          altText: title,
        }),
      });
      if (!res.data.uploadUrl.includes('storage-unconfigured.local')) {
        await fetch(res.data.uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type },
          body: file,
        });
      }
      setNotice('Photo attached to listing.');
      await loadListing();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/listings/${listing.id}/publish`, { method: 'POST' });
      setNotice('Listing is now Active and visible in public search.');
      await loadListing();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish listing.');
    } finally {
      setBusy(false);
    }
  };

  const handleArchive = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/listings/${listing.id}/archive`, { method: 'POST' });
      setConfirmArchive(false);
      await loadListing();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to archive listing.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/listings/${listing.id}`, { method: 'DELETE' });
      setConfirmRemove(false);
      router.push('/my-listings');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove listing.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Listing</h1>
          <div className="mt-1">
            <StatusBadge status={listing.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {['DRAFT', 'ARCHIVED', 'EXPIRED'].includes(listing.status) ? (
            <Button onClick={() => void handlePublish()} disabled={busy}>
              Publish Listing
            </Button>
          ) : null}
          {listing.status === 'ACTIVE' ? (
            <Button variant="outline" onClick={() => setConfirmArchive(true)} disabled={busy}>
              Archive
            </Button>
          ) : null}
          {listing.status !== 'RESERVED' && listing.status !== 'EXCHANGED' ? (
            <Button variant="danger" onClick={() => setConfirmRemove(true)} disabled={busy}>
              Remove
            </Button>
          ) : null}
        </div>
      </div>

      {error ? <ErrorState message={error} /> : null}
      {notice ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          {notice}
        </div>
      ) : null}

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Photos ({listing.images.length}/8)
          </h2>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50">
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Upload Photo (JPEG/PNG/WebP, max 5MB)</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleUploadPhoto(e)}
              className="hidden"
              disabled={busy}
            />
          </label>
        </div>
        {listing.images.length === 0 ? (
          <p className="text-xs text-amber-800">
            At least one photo is required before you can publish this listing.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {listing.images.map((img) => (
              <div key={img.id} className="relative aspect-[4/3] overflow-hidden rounded-lg border bg-slate-100">
                <img src={img.url} alt={img.altText || listing.title} className="h-full w-full object-cover" />
                <button
                  type="button"
                  aria-label="Delete photo"
                  onClick={() =>
                    void apiRequest(`/listings/${listing.id}/images/${img.id}`, {
                      method: 'DELETE',
                    }).then(loadListing)
                  }
                  className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1.5 text-red-700 shadow hover:bg-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-slate-700">
              Title
            </label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={listing.status === 'RESERVED'}
              className="mt-1"
            />
          </div>
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-slate-700">
              Description
            </label>
            <Textarea
              id="description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={listing.status === 'RESERVED'}
              className="mt-1"
            />
          </div>
          <div>
            <label htmlFor="lookingFor" className="block text-sm font-medium text-slate-700">
              Looking For
            </label>
            <Textarea
              id="lookingFor"
              rows={2}
              value={lookingFor}
              onChange={(e) => setLookingFor(e.target.value)}
              className="mt-1"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="city" className="block text-sm font-medium text-slate-700">City</label>
              <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} className="mt-1" />
            </div>
            <div>
              <label htmlFor="area" className="block text-sm font-medium text-slate-700">Area</label>
              <Input id="area" value={area} onChange={(e) => setArea(e.target.value)} className="mt-1" />
            </div>
          </div>
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving...' : 'Save Changes'}
          </Button>
        </form>
      </Card>

      <ConfirmDialog
        open={confirmArchive}
        title="Archive this listing?"
        description="Archiving unpublishes this listing and cancels any pending proposals referencing it."
        confirmLabel="Archive Listing"
        danger={false}
        busy={busy}
        onCancel={() => setConfirmArchive(false)}
        onConfirm={() => void handleArchive()}
      />

      <ConfirmDialog
        open={confirmRemove}
        title="Remove this listing?"
        description="Removing is permanent for this listing (history is retained for audit). Pending proposals will be cancelled."
        confirmLabel="Remove Listing"
        danger
        busy={busy}
        onCancel={() => setConfirmRemove(false)}
        onConfirm={() => void handleRemove()}
      />
    </div>
  );
}
