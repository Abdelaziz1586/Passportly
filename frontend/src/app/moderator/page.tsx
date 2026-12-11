'use client';

import { useRouter } from 'next/navigation';
import * as React from 'react';
import { useAuth } from '@/components/providers/AuthProvider';
import { PageLoading } from '@/components/ui';
import { Role } from '@/types/enums';

export default function ModeratorIndexPage() {
  const router = useRouter();
  const { user, isLoading, isAuthenticated } = useAuth();

  React.useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated || !user) {
      router.replace('/login?redirect=%2Fmoderator');
      return;
    }
    if (user.role === Role.AIRLINE_MODERATOR) {
      router.replace('/moderator/airline');
    } else if (user.role === Role.HOTEL_MODERATOR) {
      router.replace('/moderator/hotel');
    } else if (user.role === Role.ADMIN) {
      router.replace('/admin');
    } else {
      router.replace('/moderator/airline');
    }
  }, [isLoading, isAuthenticated, user, router]);

  return <PageLoading message="Redirecting to your moderator workspace..." />;
}
