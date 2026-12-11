import { PaginationParams } from '@/types/api';

export interface CountryItem {
  id: string;
  externalId?: string;
  code: string;
  name: string;
  currencyCode: string;
  currencyName?: string;
  continent?: string;
}

export interface CityItem {
  id: string;
  externalId?: string;
  name: string;
  countryId: string;
  countryCode: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
}

export interface AirportItem {
  id: string;
  externalId?: string;
  iataCode: string;
  icaoCode?: string;
  name: string;
  cityId?: string;
  cityName?: string;
  countryId?: string;
  countryCode?: string;
  timezone: string;
  latitude?: number;
  longitude?: number;
}

export interface AttractionItem {
  id: string;
  externalId?: string;
  name: string;
  cityId?: string;
  cityName?: string;
  countryId?: string;
  countryCode?: string;
  category?: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  estimatedCost?: number;
  currency?: string;
  imageUrl?: string;
}

export interface ListCountriesParams extends PaginationParams {
  search?: string;
  code?: string;
  currencyCode?: string;
  continent?: string;
}

export interface ListCitiesParams extends PaginationParams {
  search?: string;
  countryCode?: string;
}

export interface ListAirportsParams extends PaginationParams {
  search?: string;
  iataCode?: string;
  name?: string;
  city?: string;
  countryCode?: string;
}

export interface ListAttractionsParams extends PaginationParams {
  search?: string;
  cityId?: string;
  cityName?: string;
  countryCode?: string;
  category?: string;
}
