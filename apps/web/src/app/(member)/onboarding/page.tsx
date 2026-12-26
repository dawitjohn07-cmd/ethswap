'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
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

export default function OnboardingPage() {
  const router = useRouter();
  const { member, loading, refreshUser } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [bio, setBio] = useState('');
  const [preferredContact, setPreferredContact] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (member) {
      setDisplayName(member.displayName);
      setCity(member.city ?? '');
      setArea(member.area ?? '');
      setBio(member.bio ?? '');
      setPreferredContact(member.preferredContact ?? '');
    }
  }, [member]);

  if (loading) return <LoadingState />;
  if (!member) return <PermissionDeniedState message="Please sign in to complete your profile." />;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiRequest('/members/me', {
        method: 'PATCH',
        body: JSON.stringify({
          displayName,
          city: city || undefined,
          area: area || undefined,
          bio: bio || null,
          preferredContact: preferredContact || null,
        }),
      });
      await refreshUser();
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl py-4">
      <Card>
        <h1 className="text-2xl font-bold text-slate-900">Complete Your Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Your display name, city/area, and bio are shown on your public profile. Your email and private details stay hidden.
        </p>
        {error ? <div className="mt-4"><ErrorState message={error} /></div> : null}

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div>
            <label htmlFor="displayName" className="block text-sm font-medium text-slate-700">
              Display name *
            </label>
            <Input
              id="displayName"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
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
                className="mt-1"
              />
            </div>
          </div>
          <div>
            <label htmlFor="bio" className="block text-sm font-medium text-slate-700">
              Public Bio (optional)
            </label>
            <Textarea
              id="bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell other members what kinds of items you typically exchange..."
              className="mt-1"
            />
          </div>
          <div>
            <label htmlFor="preferredContact" className="block text-sm font-medium text-slate-700">
              Preferred handover / contact note (optional)
            </label>
            <Input
              id="preferredContact"
              value={preferredContact}
              onChange={(e) => setPreferredContact(e.target.value)}
              placeholder="e.g. Available weekends near Bole Medhanialem"
              className="mt-1"
            />
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save & Continue to Dashboard'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
