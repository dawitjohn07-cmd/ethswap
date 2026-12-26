'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, Moon, Search, Sun } from 'lucide-react';
import { formatEtbMinor, TRUST_AND_SAFETY_NOTICE } from '@ethswap/domain-types';
import { apiRequest } from '@/lib/api/client';
import { useAuth } from '@/lib/auth/auth-context';
import { ListingSummary } from '@/components/listings/listing-card';

interface NotifPreview {
  id: string;
  title: string;
  body: string;
  resourceType: string | null;
  resourceId: string | null;
  readAt: string | null;
}

export function BrandLogoSvg() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="15" height="15" rx="4" stroke="currentColor" strokeWidth="2.4" />
      <rect
        x="11"
        y="11"
        width="15"
        height="15"
        rx="4"
        fill="#C84323"
        fillOpacity="0.14"
        stroke="#C84323"
        strokeWidth="2.4"
      />
    </svg>
  );
}

function isWorkspaceRoute(pathname: string): boolean {
  return /^\/(dashboard|my-listings|proposals|exchanges|saved|notifications|report|onboarding|settings|admin)/.test(
    pathname,
  );
}

function isFullBleedRoute(pathname: string): boolean {
  return (
    pathname === '/' ||
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password' ||
    pathname === '/verify-email'
  );
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { member, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [notifOpen, setNotifOpen] = useState(false);
  const [acctOpen, setAcctOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdHits, setCmdHits] = useState<ListingSummary[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifs, setRecentNotifs] = useState<NotifPreview[]>([]);

  const isStaff =
    member?.role === 'ADMIN' ||
    member?.role === 'MODERATOR' ||
    member?.role === 'SUPPORT';

  useEffect(() => {
    const current = document.documentElement.getAttribute('data-theme');
    if (current === 'dark' || current === 'light') {
      setTheme(current);
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('ethswap_theme', next);
    } catch {
      // ignore storage errors
    }
  };

  const fetchNotifications = useCallback(async () => {
    if (!member) {
      setUnreadCount(0);
      setRecentNotifs([]);
      return;
    }
    try {
      const res = await apiRequest<{
        notifications: NotifPreview[];
        unreadCount: number;
      }>('/notifications?limit=5');
      setUnreadCount(res.data.unreadCount);
      setRecentNotifs(res.data.notifications);
    } catch {
      // ignore background fetch errors
    }
  }, [member]);

  useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications, pathname]);

  useEffect(() => {
    setNotifOpen(false);
    setAcctOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen(true);
      }
      if (e.key === 'Escape') {
        setCmdOpen(false);
        setNotifOpen(false);
        setAcctOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!cmdOpen) return;
    const controller = new AbortController();
    const qs = cmdQuery.trim()
      ? `?q=${encodeURIComponent(cmdQuery.trim())}&limit=6`
      : '?limit=6';
    apiRequest<ListingSummary[]>(`/listings${qs}`, { signal: controller.signal })
      .then((res) => setCmdHits(res.data))
      .catch(() => undefined);
    return () => controller.abort();
  }, [cmdOpen, cmdQuery]);

  const markAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
      await fetchNotifications();
    } catch {
      // ignore
    }
  };

  const notifHref = (n: NotifPreview) => {
    if (!n.resourceId) return '/notifications';
    if (n.resourceType === 'PROPOSAL') return `/proposals/${n.resourceId}`;
    if (n.resourceType === 'EXCHANGE') return `/exchanges/${n.resourceId}`;
    if (n.resourceType === 'LISTING') return `/listings/${n.resourceId}`;
    return '/notifications';
  };

  const useSidebar = isWorkspaceRoute(pathname) && Boolean(member);
  const fullBleed = isFullBleedRoute(pathname);
  const inAdmin = pathname.startsWith('/admin');

  return (
    <div
      className="flex min-h-screen flex-col"
      onClick={() => {
        if (notifOpen) setNotifOpen(false);
        if (acctOpen) setAcctOpen(false);
      }}
    >
      <header className="topbar">
        <div className="topbar-inner">
          <div className="flex items-center gap-5">
            <Link href="/" className="brand" aria-label="EthSwap Home">
              <BrandLogoSvg />
              <div>
                <span className="brand-wordmark">EthSwap</span>
                <span className="brand-sub">Ethiopia · ETB</span>
              </div>
            </Link>

            <nav className="nav-links" aria-label="Primary">
              <Link href="/" className={`nav-link ${pathname === '/' ? 'active' : ''}`}>
                Discover
              </Link>
              <Link
                href="/browse"
                className={`nav-link ${pathname.startsWith('/browse') ? 'active' : ''}`}
              >
                Marketplace
              </Link>
              <Link
                href="/safety"
                className={`nav-link ${pathname === '/safety' ? 'active' : ''}`}
              >
                Safety
              </Link>
              {member ? (
                <Link
                  href="/dashboard"
                  className={`nav-link ${
                    isWorkspaceRoute(pathname) && !inAdmin ? 'active' : ''
                  }`}
                >
                  Workspace
                </Link>
              ) : null}
              {isStaff ? (
                <Link
                  href="/admin"
                  className={`nav-link ${inAdmin ? 'active' : ''}`}
                >
                  Admin
                </Link>
              ) : null}
            </nav>
          </div>

          <button
            type="button"
            className="cmd-trigger"
            onClick={() => setCmdOpen(true)}
            aria-label="Open quick search"
          >
            <span className="flex items-center gap-2">
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Search items, categories, jump...</span>
            </span>
            <span className="kbd">⌘K</span>
          </button>

          <div className="topbar-right">
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={toggleTheme}
              title="Toggle Light / Obsidian Dark Mode"
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {!loading && member ? (
              <div className="notif-wrap" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    setAcctOpen(false);
                  }}
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {unreadCount > 0 ? (
                    <span className="notif-dot">{unreadCount}</span>
                  ) : null}
                </button>

                {notifOpen ? (
                  <div className="popover">
                    <div
                      className="flex items-center justify-between px-3.5 py-3"
                      style={{ borderBottom: '1px solid var(--border)' }}
                    >
                      <strong className="text-xs font-bold">Notifications</strong>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => void markAllRead()}
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto">
                      {recentNotifs.length > 0 ? (
                        recentNotifs.map((n) => (
                          <Link
                            key={n.id}
                            href={notifHref(n)}
                            onClick={() => setNotifOpen(false)}
                            className="block px-3.5 py-2.5"
                            style={{
                              borderBottom: '1px solid var(--border-subtle)',
                              background: n.readAt ? 'transparent' : 'var(--accent-soft)',
                            }}
                          >
                            <div className="text-xs font-bold">{n.title}</div>
                            <div
                              className="mt-0.5 text-xs"
                              style={{ color: 'var(--ink-secondary)' }}
                            >
                              {n.body}
                            </div>
                          </Link>
                        ))
                      ) : (
                        <div
                          className="p-6 text-center text-xs"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          All caught up
                        </div>
                      )}
                    </div>
                    <Link
                      href="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="block py-2.5 text-center text-xs font-semibold"
                      style={{
                        color: 'var(--accent)',
                        background: 'var(--bg-sunken)',
                      }}
                    >
                      View all notifications →
                    </Link>
                  </div>
                ) : null}
              </div>
            ) : null}

            <Link
              href={member ? '/my-listings/new' : '/register'}
              className="btn btn-accent btn-sm desktop-only"
            >
              + List Item
            </Link>

            {!loading && member ? (
              <div className="notif-wrap" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '4px 6px', height: '38px' }}
                  onClick={() => {
                    setAcctOpen((v) => !v);
                    setNotifOpen(false);
                  }}
                  aria-label="Account menu"
                >
                  <span className={`avatar ${isStaff ? 'avatar-accent' : ''}`}>
                    {initialsOf(member.displayName)}
                  </span>
                </button>

                {acctOpen ? (
                  <div className="popover" style={{ width: '240px' }}>
                    <div
                      className="p-3.5"
                      style={{ borderBottom: '1px solid var(--border)' }}
                    >
                      <div className="text-sm font-bold">{member.displayName}</div>
                      <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                        {member.email}
                      </div>
                      <span
                        className={`badge mt-1.5 ${isStaff ? 'badge-accent' : 'badge-slate'}`}
                      >
                        {member.role}
                      </span>
                    </div>
                    <div className="p-1.5">
                      <Link href="/dashboard" className="sidebar-link">
                        Dashboard
                      </Link>
                      <Link href="/my-listings" className="sidebar-link">
                        My Listings
                      </Link>
                      <Link href="/proposals" className="sidebar-link">
                        Proposals
                      </Link>
                      <Link href="/exchanges" className="sidebar-link">
                        Exchanges
                      </Link>
                      <Link href="/saved" className="sidebar-link">
                        Saved Items
                      </Link>
                      <Link href="/settings" className="sidebar-link">
                        Account Settings
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          void logout().then(() => {
                            setAcctOpen(false);
                            router.push('/');
                          })
                        }
                        className="sidebar-link w-full text-left"
                        style={{ color: 'var(--status-crimson)' }}
                      >
                        Sign out
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : !loading ? (
              <Link href="/login" className="btn btn-primary btn-sm">
                Sign in
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      {member?.status === 'SUSPENDED' ? (
        <div role="alert" className="suspended-banner">
          ⚠ Your account ({member.displayName}) is currently suspended. Creating listings,
          proposing exchanges, and messaging are restricted pending review.
        </div>
      ) : null}

      <div className="flex-1">
        {useSidebar ? (
          <div className="workspace-shell">
            <aside className="sidebar">
              <Link
                href="/browse"
                className="sidebar-link mb-2"
                style={{ color: 'var(--ink-muted)' }}
              >
                ← Browse Marketplace
              </Link>

              {inAdmin && isStaff ? (
                <>
                  <div className="sidebar-group-title">Admin Console</div>
                  <Link
                    href="/admin"
                    className={`sidebar-link ${pathname === '/admin' ? 'active' : ''}`}
                  >
                    Overview
                  </Link>
                  <Link
                    href="/admin/moderation"
                    className={`sidebar-link ${
                      pathname.startsWith('/admin/moderation') ? 'active' : ''
                    }`}
                  >
                    Moderation Queue
                  </Link>
                  {member?.role === 'ADMIN' ? (
                    <>
                      <Link
                        href="/admin/members"
                        className={`sidebar-link ${
                          pathname === '/admin/members' ? 'active' : ''
                        }`}
                      >
                        Members
                      </Link>
                      <Link
                        href="/admin/categories"
                        className={`sidebar-link ${
                          pathname === '/admin/categories' ? 'active' : ''
                        }`}
                      >
                        Categories
                      </Link>
                      <Link
                        href="/admin/audit-logs"
                        className={`sidebar-link ${
                          pathname === '/admin/audit-logs' ? 'active' : ''
                        }`}
                      >
                        Audit Logs
                      </Link>
                      <Link
                        href="/admin/settings"
                        className={`sidebar-link ${
                          pathname === '/admin/settings' ? 'active' : ''
                        }`}
                      >
                        System Settings
                      </Link>
                    </>
                  ) : null}
                  <div className="sidebar-group-title">Member</div>
                  <Link href="/dashboard" className="sidebar-link">
                    Member Workspace →
                  </Link>
                </>
              ) : (
                <>
                  <div className="sidebar-group-title">Workspace</div>
                  <Link
                    href="/dashboard"
                    className={`sidebar-link ${pathname === '/dashboard' ? 'active' : ''}`}
                  >
                    Dashboard
                  </Link>
                  <Link
                    href="/my-listings"
                    className={`sidebar-link ${pathname === '/my-listings' ? 'active' : ''}`}
                  >
                    My Listings
                  </Link>
                  <Link
                    href="/my-listings/new"
                    className={`sidebar-link ${
                      pathname === '/my-listings/new' ? 'active' : ''
                    }`}
                  >
                    + New Listing
                  </Link>

                  <div className="sidebar-group-title">Trading</div>
                  <Link
                    href="/proposals"
                    className={`sidebar-link ${
                      pathname.startsWith('/proposals') ? 'active' : ''
                    }`}
                  >
                    Proposals
                  </Link>
                  <Link
                    href="/exchanges"
                    className={`sidebar-link ${
                      pathname.startsWith('/exchanges') ? 'active' : ''
                    }`}
                  >
                    Exchanges
                  </Link>
                  <Link
                    href="/saved"
                    className={`sidebar-link ${pathname === '/saved' ? 'active' : ''}`}
                  >
                    Saved Items
                  </Link>

                  <div className="sidebar-group-title">Account</div>
                  <Link
                    href="/notifications"
                    className={`sidebar-link ${
                      pathname === '/notifications' ? 'active' : ''
                    }`}
                  >
                    <span>Notifications</span>
                    {unreadCount > 0 ? (
                      <span className="sidebar-count">{unreadCount}</span>
                    ) : null}
                  </Link>
                  <Link
                    href="/settings"
                    className={`sidebar-link ${pathname === '/settings' ? 'active' : ''}`}
                  >
                    Settings
                  </Link>
                  <Link
                    href="/report"
                    className={`sidebar-link ${pathname === '/report' ? 'active' : ''}`}
                  >
                    Report Issue
                  </Link>

                  {isStaff ? (
                    <>
                      <div className="sidebar-group-title">Staff</div>
                      <Link href="/admin" className="sidebar-link">
                        Admin Console →
                      </Link>
                    </>
                  ) : null}
                </>
              )}
            </aside>
            <main className="view-enter">{children}</main>
          </div>
        ) : fullBleed ? (
          <main>{children}</main>
        ) : (
          <main className="eth-container py-8 view-enter">{children}</main>
        )}
      </div>

      <footer className="eth-footer">
        <div className="eth-container">
          <div className="footer-grid">
            <div>
              <Link href="/" className="brand mb-3">
                <BrandLogoSvg />
                <span className="brand-wordmark">EthSwap</span>
              </Link>
              <p
                className="max-w-sm text-xs leading-relaxed"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {TRUST_AND_SAFETY_NOTICE}
              </p>
            </div>
            <div>
              <h4>Marketplace</h4>
              <Link href="/browse">Browse Listings</Link>
              <Link href="/my-listings/new">List an Item</Link>
              <Link href="/proposals">Trade Proposals</Link>
              <Link href="/exchanges">Active Exchanges</Link>
            </div>
            <div>
              <h4>Trust &amp; Safety</h4>
              <Link href="/safety">Safety Guidance</Link>
              <Link href="/prohibited-items">Prohibited Items</Link>
              <Link href="/report">Report an Issue</Link>
              <Link href="/terms">Terms of Service</Link>
            </div>
            <div>
              <h4>Platform</h4>
              <Link href="/privacy">Privacy Notice</Link>
              <Link href="/login">Sign In</Link>
              <Link href="/register">Create Account</Link>
              {isStaff ? <Link href="/admin">Admin Console</Link> : null}
            </div>
          </div>
          <div
            className="flex flex-wrap items-center justify-between gap-3 pt-5 text-xs"
            style={{
              borderTop: '1px solid var(--border)',
              color: 'var(--ink-muted)',
            }}
          >
            <span>
              © {new Date().getFullYear()} EthSwap Ethiopia. Structured item-for-item
              exchange.
            </span>
            <span className="mono">CURRENCY: ETB · DIRECT IN-PERSON HANDOVER</span>
          </div>
        </div>
      </footer>

      <nav className="mobile-bottom-bar" aria-label="Mobile Navigation">
        <Link href="/" className={`mob-tab ${pathname === '/' ? 'active' : ''}`}>
          <span>Home</span>
        </Link>
        <Link
          href="/browse"
          className={`mob-tab ${pathname.startsWith('/browse') ? 'active' : ''}`}
        >
          <span>Browse</span>
        </Link>
        <Link
          href={member ? '/my-listings/new' : '/register'}
          className="mob-tab-plus"
          aria-label="List Item"
        >
          +
        </Link>
        <Link
          href="/proposals"
          className={`mob-tab ${pathname.startsWith('/proposals') ? 'active' : ''}`}
        >
          <span>Inbox</span>
        </Link>
        <Link
          href={member ? '/dashboard' : '/login'}
          className={`mob-tab ${pathname === '/dashboard' ? 'active' : ''}`}
        >
          <span>{member ? 'Menu' : 'Sign in'}</span>
        </Link>
      </nav>

      {cmdOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick search"
          className="modal-backdrop"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="modal-card cmd-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              className="cmd-input-row"
              onSubmit={(e) => {
                e.preventDefault();
                setCmdOpen(false);
                router.push(
                  cmdQuery.trim()
                    ? `/browse?q=${encodeURIComponent(cmdQuery.trim())}`
                    : '/browse',
                );
              }}
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Search active listings or jump to a section..."
              />
              <span className="kbd">ESC</span>
            </form>
            <div className="cmd-list">
              <div className="cmd-group">Active Listings</div>
              {cmdHits.length > 0 ? (
                cmdHits.map((l) => (
                  <Link
                    key={l.id}
                    href={`/listings/${l.id}`}
                    onClick={() => setCmdOpen(false)}
                    className="cmd-item"
                  >
                    <span className="truncate">{l.title}</span>
                    <span className="mono text-xs">
                      {l.estimatedValueMinor !== null && l.estimatedValueMinor !== undefined
                        ? formatEtbMinor(l.estimatedValueMinor)
                        : l.area}
                    </span>
                  </Link>
                ))
              ) : (
                <div className="px-3 py-2 text-xs" style={{ color: 'var(--ink-muted)' }}>
                  No matching listings
                </div>
              )}

              <div className="cmd-group">Quick Navigation</div>
              <Link
                href="/browse"
                onClick={() => setCmdOpen(false)}
                className="cmd-item"
              >
                <span>Browse Marketplace</span>
                <span className="kbd">/browse</span>
              </Link>
              {member ? (
                <Link
                  href="/dashboard"
                  onClick={() => setCmdOpen(false)}
                  className="cmd-item"
                >
                  <span>Member Workspace</span>
                  <span className="kbd">/dashboard</span>
                </Link>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setCmdOpen(false)}
                  className="cmd-item"
                >
                  <span>Sign in</span>
                  <span className="kbd">/login</span>
                </Link>
              )}
              {isStaff ? (
                <Link
                  href="/admin"
                  onClick={() => setCmdOpen(false)}
                  className="cmd-item"
                >
                  <span>Admin Console</span>
                  <span className="kbd">/admin</span>
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
