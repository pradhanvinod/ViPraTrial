'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { UserRole } from '@pradhans-cafe/shared-types';
import { useAuth } from '@/modules/authentication/AuthContext';

export default function AccountPage() {
  const { user, loading, login, register, logout } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ name, email, phone: phone || undefined, password });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="h-64 animate-pulse rounded-2xl bg-brand-stone/60" />
      </div>
    );
  }

  if (user) {
    const isStaff =
      user.role === UserRole.ADMIN ||
      user.role === UserRole.MANAGER ||
      user.role === UserRole.STAFF;

    return (
      <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-brand-line bg-brand-ivory p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-roast">
            Authenticated Session
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-brand-espresso">
            {user.name}
          </h1>
          <p className="mt-1 text-sm text-brand-umber">{user.email}</p>
          <span className="mt-3 inline-block rounded-full bg-brand-stone px-3 py-1 text-xs font-semibold text-brand-espresso">
            Role: {user.role}
          </span>

          <div className="mt-8 flex flex-wrap gap-3">
            {isStaff && (
              <Link
                href="/admin"
                className="rounded-full bg-brand-espresso px-6 py-2.5 text-xs font-semibold text-brand-cream hover:bg-brand-roast"
              >
                Open Admin Dashboard
              </Link>
            )}
            <Link
              href="/menu"
              className="rounded-full border border-brand-line bg-white px-6 py-2.5 text-xs font-semibold text-brand-espresso"
            >
              Browse Menu
            </Link>
            <button
              type="button"
              onClick={logout}
              className="rounded-full border border-red-200 px-5 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-brand-line bg-brand-ivory p-6 sm:p-8">
        <div className="flex gap-2 rounded-full bg-brand-stone p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex-1 rounded-full py-2 ${
              mode === 'login' ? 'bg-brand-espresso text-brand-cream' : 'text-brand-umber'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex-1 rounded-full py-2 ${
              mode === 'register' ? 'bg-brand-espresso text-brand-cream' : 'text-brand-umber'
            }`}
          >
            Create Account
          </button>
        </div>

        <h1 className="mt-6 font-display text-3xl font-semibold text-brand-espresso">
          {mode === 'login' ? 'Welcome Back' : 'Join Our Cafe'}
        </h1>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'register' && (
            <>
              <label className="block text-xs font-semibold text-brand-espresso">
                Full Name
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal"
                />
              </label>
              <label className="block text-xs font-semibold text-brand-espresso">
                Phone (optional)
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal"
                />
              </label>
            </>
          )}

          <label className="block text-xs font-semibold text-brand-espresso">
            Email
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal"
            />
          </label>

          <label className="block text-xs font-semibold text-brand-espresso">
            Password
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-brand-line bg-white px-3.5 py-2.5 text-sm font-normal"
            />
          </label>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-brand-espresso py-3 text-sm font-semibold text-brand-cream hover:bg-brand-roast"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Customer Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
