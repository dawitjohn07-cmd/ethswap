'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeftRight,
  Bell,
  Bookmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  Shield,
  X,
} from 'lucide-react';
import { TRUST_AND_SAFETY_NOTICE } from '@ethswap/domain-types';
import { useAuth } from '@/lib/auth/auth-context';
import { Button } from '@/components/ui/primitives';
import { cn } from '@/lib/utils/cn';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { member, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/browse?q=${encodeURIComponent(q)}` : '/browse');
  };

  const navItems = [
    { href: '/browse', label: 'Browse', icon: Search, auth: false },
    { href: '/my-listings', label: 'My Listings', icon: Package, auth: true },
    { href: '/proposals', label: 'Proposals', icon: ArrowLeftRight, auth: true },
    { href: '/exchanges', label: 'Exchanges', icon: LayoutDashboard, auth: true },
    { href: '/saved', label: 'Saved', icon: Bookmark, auth: true },
    { href: '/notifications', label: 'Notifications', icon: Bell, auth: true },
  ];

  const isStaff =
    member?.role === 'ADMIN' ||
    member?.role === 'MODERATOR' ||
    member?.role === 'SUPPORT';

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2 text-lg font-bold tracking-tight text-emerald-800"
            >
              <ArrowLeftRight className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              <span>EthSwap</span>
            </Link>

            <form onSubmit={handleSearch} className="hidden md:flex md:w-72 lg:w-96">
              <label htmlFor="header-search" className="sr-only">
                Search items to exchange
              </label>
              <div className="relative w-full">
                <Search
                  className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="header-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search items, categories, or looking-for..."
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
            </form>
          </div>

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {navItems
              .filter((item) => !item.auth || Boolean(member))
              .map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'rounded-lg px-3 py-2 text-sm font-medium transition',
                    pathname.startsWith(item.href)
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'text-slate-700 hover:bg-slate-100',
                  )}
                >
                  {item.label}
                </Link>
              ))}
            {isStaff ? (
              <Link
                href="/admin"
                className={cn(
                  'inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition',
                  pathname.startsWith('/admin')
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100',
                )}
              >
                <Shield className="h-4 w-4" aria-hidden="true" />
                Admin
              </Link>
            ) : null}
          </nav>

          <div className="flex items-center gap-2">
            {!loading && member ? (
              <>
                <Link href="/dashboard" className="hidden sm:inline-flex">
                  <Button variant="outline" size="sm">
                    {member.displayName}
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void logout().then(() => router.push('/'))}
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </Button>
              </>
            ) : !loading ? (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" size="sm">
                    Register
                  </Button>
                </Link>
              </>
            ) : null}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {member?.status === 'SUSPENDED' ? (
          <div
            role="alert"
            className="border-t border-red-200 bg-red-50 px-4 py-2 text-center text-xs font-medium text-red-900"
          >
            Your account is currently suspended. Creating listings, sending proposals, and messaging are disabled.
          </div>
        ) : null}

        {mobileMenuOpen ? (
          <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
            <form onSubmit={handleSearch} className="mb-3">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search items..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </form>
            <div className="flex flex-col gap-1">
              {navItems
                .filter((item) => !item.auth || Boolean(member))
                .map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {item.label}
                  </Link>
                ))}
              {member ? (
                <>
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Dashboard
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Account Settings
                  </Link>
                </>
              ) : null}
              {isStaff ? (
                <Link
                  href="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-900 hover:bg-slate-100"
                >
                  Admin & Moderation
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <p className="max-w-4xl text-xs leading-relaxed text-slate-600">
            {TRUST_AND_SAFETY_NOTICE}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <span>© {new Date().getFullYear()} EthSwap — Item-for-Item Exchange Platform (ETB)</span>
            <div className="flex flex-wrap gap-4">
              <Link href="/safety" className="hover:text-slate-900">
                Safety Guidance
              </Link>
              <Link href="/prohibited-items" className="hover:text-slate-900">
                Prohibited Items
              </Link>
              <Link href="/terms" className="hover:text-slate-900">
                Terms of Service
              </Link>
              <Link href="/privacy" className="hover:text-slate-900">
                Privacy Notice
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
