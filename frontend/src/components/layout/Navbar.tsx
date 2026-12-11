'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as React from 'react';
import { Compass, LogOut, Menu, User as UserIcon, X, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { NotificationBellSlot } from '@/components/slots/NotificationBellSlot';
import { Badge, Button, useToast } from '@/components/ui';
import { PUBLIC_NAV_LINKS, ROLE_NAV_LINKS } from '@/config/navigation';
import { BRAND, getRoleLabel } from '@/config/theme';

export function Navbar() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  const roleLinks = user ? ROLE_NAV_LINKS[user.role] ?? [] : [];
  const allLinks = [...PUBLIC_NAV_LINKS, ...roleLinks];
  const isCompactNav = allLinks.length > 9;

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      toast({ variant: 'success', title: 'Signed out', description: 'Your session has been closed.' });
      setMobileOpen(false);
      router.push('/');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      {user?.mustChangePassword && (
        <div className="border-b border-warning-border bg-warning-soft px-4 py-2 text-xs text-warning">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 font-medium">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Your account requires a password update before continuing normal operations.
            </span>
            <Link
              href="/profile?tab=security&forcePasswordChange=1"
              className="shrink-0 font-semibold underline underline-offset-2"
            >
              Update Password
            </Link>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3 xl:gap-4">
            <Link href="/" className="flex shrink-0 items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                <Compass className="h-5 w-5" />
              </span>
              <span className="whitespace-nowrap text-lg font-bold tracking-tight text-text">
                {BRAND.name}
              </span>
            </Link>

            <nav
              className="hidden min-w-0 items-center gap-0.5 lg:flex"
              aria-label="Main navigation"
            >
              {allLinks.map((item) => {
                const isActive =
                  item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`shrink-0 whitespace-nowrap rounded-lg font-medium transition-colors ${
                      isCompactNav
                        ? 'px-1.5 py-1.5 text-xs xl:px-2 xl:text-[13px]'
                        : 'px-2 py-1.5 text-sm xl:px-2.5'
                    } ${
                      isActive
                        ? 'bg-primary-soft text-primary'
                        : 'text-text-muted hover:bg-surface-muted hover:text-text'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="hidden shrink-0 items-center gap-1.5 lg:flex">
            {isLoading ? (
              <div className="h-9 w-28 animate-pulse rounded-lg bg-surface-muted" />
            ) : isAuthenticated && user ? (
              <>
                <NotificationBellSlot />
                <Link
                  href="/profile"
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm font-medium text-text transition-colors hover:bg-surface-muted"
                >
                  <UserIcon className="h-4 w-4 shrink-0 text-primary" />
                  <span className="max-w-20 truncate">{user.firstName}</span>
                  <Badge variant="primary" className="hidden 2xl:inline-flex">
                    {getRoleLabel(user.role)}
                  </Badge>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void handleLogout()}
                  isLoading={loggingOut}
                  aria-label="Log out"
                  className="shrink-0 whitespace-nowrap px-2"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden 2xl:inline">Log out</span>
                </Button>
              </>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="whitespace-nowrap">
                    Sign in
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" size="sm" className="whitespace-nowrap">
                    Create account
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-text-muted hover:bg-surface-muted lg:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-border bg-surface px-4 py-4 lg:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {allLinks.map((item) => {
                const isActive =
                  item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive
                        ? 'bg-primary-soft text-primary'
                        : 'text-text-muted hover:bg-surface-muted hover:text-text'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
              {isAuthenticated && user ? (
                <>
                  <div className="flex items-center justify-between px-1">
                    <Link
                      href="/profile"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2 text-sm font-semibold text-text"
                    >
                      <UserIcon className="h-4 w-4 text-primary" />
                      <span>
                        {user.firstName} {user.lastName}
                      </span>
                    </Link>
                    <NotificationBellSlot />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    fullWidth
                    onClick={() => void handleLogout()}
                    isLoading={loggingOut}
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </Button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm" fullWidth>
                      Sign in
                    </Button>
                  </Link>
                  <Link href="/register" onClick={() => setMobileOpen(false)}>
                    <Button variant="primary" size="sm" fullWidth>
                      Create account
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
