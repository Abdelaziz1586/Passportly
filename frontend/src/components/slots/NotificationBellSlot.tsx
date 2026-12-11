'use client';

import { NotificationBell } from '@/components/notifications';
import { useAuth } from '@/components/providers/AuthProvider';

/**
 * Extension slot for #136 (M2-06 Notifications Center & Bell Dropdown).
 */
export function NotificationBellSlot() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return null;

  return <NotificationBell />;
}
