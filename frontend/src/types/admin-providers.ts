import { ProviderType } from '@/types/enums';

export interface DiscoveredProviderItem {
  id: string;
  type: ProviderType;
  name: string;
  subtitle?: string;
  isActive?: boolean;
  moderators: { id: string; name: string; email: string }[];
  source: string;
}

export interface ProviderDetailSummary {
  id: string;
  type: ProviderType;
  name: string;
  isActive: boolean;
  iataCode?: string;
  icaoCode?: string;
  cityName?: string;
  countryCode?: string;
  starRating?: number;
  address?: string;
  description?: string;
}

export interface DeactivateProviderResponse {
  message: string;
  id: string;
  type: ProviderType;
  name: string;
  isActive: boolean;
  deactivatedAt: string;
  moderatorsNotified: number;
  travelersNotified: number;
}

export interface ReactivateProviderResponse {
  message: string;
  id: string;
  type: ProviderType;
  name: string;
  isActive: boolean;
  moderatorsNotified: number;
}

export interface HotelSearchProviderHit {
  id: string;
  name: string;
  cityName?: string;
  countryCode?: string;
  starRating?: number;
  pricePerNight?: number;
  currency?: string;
}

export interface FlightSearchProviderHit {
  airlineId: string;
  airlineName: string;
  iataCode?: string;
  sampleFlightNumber: string;
  departureTime: string;
}
