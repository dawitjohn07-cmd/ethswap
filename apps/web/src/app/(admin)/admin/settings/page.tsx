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

interface SettingRow {
  key: string;
  value: unknown;
  description: string | null;
}

export default function AdminSettingsPage() {
  const { member, loading: authLoading } = useAuth();
  const [settings, setSettings] = useState<SettingRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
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
      const res = await apiRequest<SettingRow[]>('/admin/settings');
      setSettings(res.data);
      const map: Record<string, string> = {};
      for (const s of res.data) {
        map[s.key] = typeof s.value === 'string' ? s.value : JSON.stringify(s.value);
      }
      setDrafts(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load settings.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void load();
  }, [load]);

  if (authLoading || loading) return <LoadingState />;
  if (!isAdmin) return <PermissionDeniedState message="Administrator access required." />;

  const saveSetting = async (key: string) => {
    setError(null);
    let parsed: unknown = drafts[key];
    try {
      parsed = JSON.parse(drafts[key]);
    } catch {
      parsed = drafts[key];
    }
    await apiRequest(`/admin/settings/${encodeURIComponent(key)}`, {
      method: 'PATCH',
      body: JSON.stringify({ value: parsed }),
    });
    await load();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">System Settings</h1>
      {error ? <ErrorState message={error} /> : null}
      <div className="space-y-4">
        {settings.map((s) => (
          <Card key={s.key} className="space-y-2">
            <p className="text-sm font-semibold text-slate-900">{s.key}</p>
            {s.description ? <p className="text-xs text-slate-500">{s.description}</p> : null}
            <div className="flex gap-2">
              <Input
                value={drafts[s.key] ?? ''}
                onChange={(e) => setDrafts({ ...drafts, [s.key]: e.target.value })}
              />
              <Button size="sm" onClick={() => void saveSetting(s.key)}>
                Save
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
