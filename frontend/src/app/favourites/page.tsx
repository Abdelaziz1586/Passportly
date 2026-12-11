import type { Metadata } from 'next';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { FavouritesWorkspace } from '@/components/favourites/FavouritesWorkspace';
import { serverApiFetch } from '@/lib/api/server';
import { Role } from '@/types/enums';
import type { PaginatedFavouritesResponse } from '@/types/favourites';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Saved Favourites',
  description:
    'Manage your bookmarked hotels, flights, public itineraries, and travel blog stories on Passportly.',
};

export default async function FavouritesPage() {
  let initialData: PaginatedFavouritesResponse | null = null;
  try {
    initialData = await serverApiFetch<PaginatedFavouritesResponse>('/favourites', {
      query: { page: 1, limit: 12 },
      withAuthCookies: true,
    });
  } catch {
    initialData = null;
  }

  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER]}>
      <FavouritesWorkspace initialData={initialData} />
    </RequireAuth>
  );
}
