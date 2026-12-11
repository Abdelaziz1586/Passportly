import { apiFetch } from '@/lib/api/client';
import { FavouriteTargetType } from '@/types/enums';
import type {
  FavouriteCheckResponse,
  FavouriteItem,
  PaginatedFavouritesResponse,
} from '@/types/favourites';

export const favouritesApi = {
  list(params?: {
    page?: number;
    limit?: number;
    targetType?: FavouriteTargetType;
  }): Promise<PaginatedFavouritesResponse> {
    return apiFetch<PaginatedFavouritesResponse>('/favourites', {
      method: 'GET',
      query: params,
    });
  },

  check(
    targetType: FavouriteTargetType,
    targetIds: string[],
  ): Promise<FavouriteCheckResponse> {
    return apiFetch<FavouriteCheckResponse>('/favourites/check', {
      method: 'GET',
      query: {
        targetType,
        targetIds: targetIds.join(','),
      },
    });
  },

  add(targetType: FavouriteTargetType, targetId: string): Promise<FavouriteItem> {
    return apiFetch<FavouriteItem>('/favourites', {
      method: 'POST',
      body: { targetType, targetId },
    });
  },

  remove(targetType: FavouriteTargetType, targetId: string): Promise<{ message: string }> {
    return apiFetch<{ message: string }>(
      `/favourites/${encodeURIComponent(targetType)}/${encodeURIComponent(targetId)}`,
      { method: 'DELETE' },
    );
  },
};
