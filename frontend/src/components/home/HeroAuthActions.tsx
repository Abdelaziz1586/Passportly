'use client';

import Link from 'next/link';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui';
import { Role } from '@/types/enums';

export function HeroAuthActions() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div className="h-10 w-44 animate-pulse rounded-lg bg-surface-muted" />;
  }

  if (isAuthenticated && user) {
    if (user.role === Role.ADMIN) {
      return (
        <div className="flex flex-wrap gap-2.5">
          <Link href="/admin">
            <Button variant="primary">Admin Console</Button>
          </Link>
          <Link href="/admin/reports">
            <Button variant="outline">Moderation Queue</Button>
          </Link>
        </div>
      );
    }

    if (user.role === Role.AIRLINE_MODERATOR) {
      return (
        <div className="flex flex-wrap gap-2.5">
          <Link href="/moderator/airline">
            <Button variant="primary">Airline Portal</Button>
          </Link>
          <Link href="/moderator/airline/flights">
            <Button variant="outline">Manage Flights</Button>
          </Link>
        </div>
      );
    }

    if (user.role === Role.HOTEL_MODERATOR) {
      return (
        <div className="flex flex-wrap gap-2.5">
          <Link href="/moderator/hotel">
            <Button variant="primary">Hotel Portal</Button>
          </Link>
          <Link href="/moderator/hotel/reservations">
            <Button variant="outline">Reservations</Button>
          </Link>
        </div>
      );
    }

    return (
      <div className="flex flex-wrap gap-2.5">
        <Link href="/itineraries">
          <Button variant="primary">My Itineraries</Button>
        </Link>
        <Link href="/bookings/flights">
          <Button variant="outline">My Bookings</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2.5">
      <Link href="/register">
        <Button variant="primary">Get Started</Button>
      </Link>
      <Link href="/login">
        <Button variant="outline">Sign In</Button>
      </Link>
    </div>
  );
}
