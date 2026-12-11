import { Role } from '@/types/enums';

export interface NavLinkItem {
  label: string;
  href: string;
  roles?: Role[];
}

export const PUBLIC_NAV_LINKS: NavLinkItem[] = [
  { label: 'Flights', href: '/flights' },
  { label: 'Hotels', href: '/hotels' },
  { label: 'Itineraries', href: '/itineraries/explore' },
  { label: 'Blog', href: '/blog' },
];

export const ROLE_NAV_LINKS: Record<Role, NavLinkItem[]> = {
  [Role.REGISTERED_USER]: [
    { label: 'My Itineraries', href: '/itineraries' },
    { label: 'Flight Bookings', href: '/bookings/flights' },
    { label: 'Hotel Bookings', href: '/bookings/hotels' },
    { label: 'Saved', href: '/favourites' },
    { label: 'My Posts', href: '/blog/mine' },
  ],
  [Role.AIRLINE_MODERATOR]: [
    { label: 'Airline Portal', href: '/moderator/airline' },
    { label: 'Manage Flights', href: '/moderator/airline/flights' },
  ],
  [Role.HOTEL_MODERATOR]: [
    { label: 'Hotel Portal', href: '/moderator/hotel' },
    { label: 'Rooms', href: '/moderator/hotel/rooms' },
    { label: 'Availability', href: '/moderator/hotel/availability' },
    { label: 'Reservations', href: '/moderator/hotel/reservations' },
  ],
  [Role.ADMIN]: [
    { label: 'Admin Console', href: '/admin' },
    { label: 'Analytics', href: '/admin/analytics' },
    { label: 'Accounts', href: '/admin/accounts' },
    { label: 'Providers', href: '/admin/providers' },
    { label: 'Reports', href: '/admin/reports' },
    { label: 'Bookings', href: '/admin/bookings' },
    { label: 'Audit Logs', href: '/admin/audit-logs' },
  ],
};

export function getDefaultHomeForRole(role?: Role | string): string {
  switch (role) {
    case Role.ADMIN:
      return '/admin';
    case Role.AIRLINE_MODERATOR:
      return '/moderator/airline';
    case Role.HOTEL_MODERATOR:
      return '/moderator/hotel';
    default:
      return '/';
  }
}
