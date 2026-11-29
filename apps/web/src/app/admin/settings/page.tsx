'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { UserRole } from '@pradhans-cafe/shared-types';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/modules/authentication/AuthContext';

interface SettingsForm {
  cafeName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  heroHeadline: string;
  heroSubheadline: string;
  storySummary: string;
  isPlaceholderBranding: boolean;
  reservationMaxCapacity: number;
  reservationAutoConfirm: boolean;
}

interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}

export default function AdminSettingsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<SettingsForm | null>(null);
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const s = await apiFetch<SettingsForm>('/admin/settings');
      setSettings(s);
      if (user?.role === UserRole.ADMIN) {
        const users = await apiFetch<StaffUser[]>('/admin/users');
        setStaff(users);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load settings');
    }
  }, [user?.role]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    try {
      await apiFetch('/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(settings),
      });
      setNotice('Cafe settings updated');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Only ADMIN can update business settings');
    }
  };

  const handleRoleChange = async (userId: string, role: UserRole) => {
    try {
      await apiFetch(`/admin/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      setNotice('Staff permission updated');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Permission update failed');
    }
  };

  return (
    <div className="space-y-8">
      {error && <p className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}
      {notice && <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</p>}

      {settings && (
        <form
          onSubmit={handleSaveSettings}
          className="space-y-4 rounded-2xl border border-brand-line bg-brand-ivory p-6"
        >
          <h2 className="font-display text-2xl font-semibold text-brand-espresso">
            Cafe Information &amp; Operations
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold">
              Cafe Name
              <input
                value={settings.cafeName}
                onChange={(e) => setSettings({ ...settings, cafeName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-brand-line bg-white px-3 py-2 text-xs font-normal"
              />
            </label>
            <label className="text-xs font-semibold">
              Tagline
              <input
                value={settings.tagline}
                onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                className="mt-1 w-full rounded-xl border border-brand-line bg-white px-3 py-2 text-xs font-normal"
              />
            </label>
            <label className="text-xs font-semibold">
              Phone
              <input
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="mt-1 w-full rounded-xl border border-brand-line bg-white px-3 py-2 text-xs font-normal"
              />
            </label>
            <label className="text-xs font-semibold">
              Email
              <input
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                className="mt-1 w-full rounded-xl border border-brand-line bg-white px-3 py-2 text-xs font-normal"
              />
            </label>
            <label className="text-xs font-semibold sm:col-span-2">
              Address
              <input
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="mt-1 w-full rounded-xl border border-brand-line bg-white px-3 py-2 text-xs font-normal"
              />
            </label>
            <label className="text-xs font-semibold sm:col-span-2">
              Hero Headline
              <input
                value={settings.heroHeadline}
                onChange={(e) => setSettings({ ...settings, heroHeadline: e.target.value })}
                className="mt-1 w-full rounded-xl border border-brand-line bg-white px-3 py-2 text-xs font-normal"
              />
            </label>
            <label className="text-xs font-semibold">
              Reservation Capacity per Slot
              <input
                type="number"
                min={1}
                value={settings.reservationMaxCapacity}
                onChange={(e) =>
                  setSettings({ ...settings, reservationMaxCapacity: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-xl border border-brand-line bg-white px-3 py-2 text-xs font-normal"
              />
            </label>
            <label className="flex items-center gap-2 pt-5 text-xs font-semibold">
              <input
                type="checkbox"
                checked={settings.reservationAutoConfirm}
                onChange={(e) =>
                  setSettings({ ...settings, reservationAutoConfirm: e.target.checked })
                }
              />
              Auto-confirm reservations when seats are available
            </label>
          </div>
          <button
            type="submit"
            className="rounded-full bg-brand-espresso px-6 py-2.5 text-xs font-semibold text-brand-cream"
          >
            Save Business Settings
          </button>
        </form>
      )}

      {user?.role === UserRole.ADMIN && (
        <div className="space-y-3 rounded-2xl border border-brand-line bg-brand-ivory p-6">
          <h2 className="font-display text-2xl font-semibold text-brand-espresso">
            Staff Permissions (RBAC)
          </h2>
          {staff.map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-line py-2.5 text-xs"
            >
              <div>
                <p className="font-semibold text-brand-espresso">{u.name}</p>
                <p className="text-brand-umber">{u.email}</p>
              </div>
              <select
                value={u.role}
                onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                className="rounded-lg border border-brand-line bg-white px-3 py-1.5 font-medium"
              >
                {Object.values(UserRole).map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
