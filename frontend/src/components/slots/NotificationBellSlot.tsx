'use client';

import Link from 'next/link';
import { Bell } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';

/**
 * Extension slot for #136 (M2-06 Notifications Center & Bell Dropdown).
 * Replace this slot's internals when implementing notifications without touching Navbar.tsx.
 */
export function NotificationBellSlot() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return null;

  return (
    <Link
      href="/notifications"
      aria-label="Notifications"
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text-muted transition-colors hover:bg-surface-muted hover:text-text"
    >
      <Bell className="h-4 w-4" />
    </Link>
  );
}
