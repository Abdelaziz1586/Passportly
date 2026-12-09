import { apiFetch } from '@/lib/api/client';
import { PaginatedResponse } from '@/types/api';
import {
  AirportItem,
  AttractionItem,
  CityItem,
  CountryItem,
  ListAirportsParams,
  ListAttractionsParams,
  ListCitiesParams,
  ListCountriesParams,
} from '@/types/reference';

export const referenceApi = {
  getCountries(params?: ListCountriesParams): Promise<PaginatedResponse<CountryItem>> {
    return apiFetch<PaginatedResponse<CountryItem>>('/countries', {
      method: 'GET',
      query: params as Record<string, string | number | undefined>,
    });
  },

  getCities(params?: ListCitiesParams): Promise<PaginatedResponse<CityItem>> {
    return apiFetch<PaginatedResponse<CityItem>>('/cities', {
      method: 'GET',
      query: params as Record<string, string | number | undefined>,
    });
  },

  getAirports(params?: ListAirportsParams): Promise<PaginatedResponse<AirportItem>> {
    return apiFetch<PaginatedResponse<AirportItem>>('/airports', {
      method: 'GET',
      query: params as Record<string, string | number | undefined>,
    });
  },

  getAttractions(params?: ListAttractionsParams): Promise<PaginatedResponse<AttractionItem>> {
    return apiFetch<PaginatedResponse<AttractionItem>>('/attractions', {
      method: 'GET',
      query: params as Record<string, string | number | undefined>,
    });
  },
};
