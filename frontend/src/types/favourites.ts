import { FavouriteTargetType } from '@/types/enums';

export interface FavouriteItem {
  id: string;
  targetType: FavouriteTargetType;
  targetId: string;
  title: string;
  subtitle?: string;
  badge?: string;
  href: string;
  isAvailable: boolean;
  createdAt?: string;
}

export interface PaginatedFavouritesResponse {
  data: FavouriteItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FavouriteCheckResponse {
  targetType: FavouriteTargetType;
  favouritedIds: string[];
}
