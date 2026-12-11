'use client';

import { useEffect, useMemo, useState } from 'react';
import { referenceApi } from '@/lib/api/reference';
import { AirportItem, CityItem, CountryItem } from '@/types/reference';

const FALLBACK_CURRENCIES = ['USD', 'EUR', 'GBP', 'EGP', 'AED', 'SAR', 'JPY'];

const MAX_COUNTRIES_PAGE_SIZE = 100;

export function useCountries(limit = 250) {
  const [countries, setCountries] = useState<CountryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const pageSize = Math.max(1, Math.min(limit, MAX_COUNTRIES_PAGE_SIZE));
    setIsLoading(true);

    async function loadAllCountries() {
      const firstPage = await referenceApi.getCountries({
        page: 1,
        limit: pageSize,
        sortBy: 'name',
        sortOrder: 'asc',
      });

      const collected = [...firstPage.data];
      const maxPages = Math.min(
        firstPage.totalPages || 1,
        Math.ceil(limit / pageSize),
      );

      if (maxPages > 1) {
        const remaining = await Promise.all(
          Array.from({ length: maxPages - 1 }, (_, idx) =>
            referenceApi.getCountries({
              page: idx + 2,
              limit: pageSize,
              sortBy: 'name',
              sortOrder: 'asc',
            }),
          ),
        );
        for (const res of remaining) {
          collected.push(...res.data);
        }
      }

      return collected.slice(0, limit);
    }

    loadAllCountries()
      .then((all) => {
        if (!active) return;
        setCountries(all);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load countries');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [limit]);

  const currencies = useMemo(() => {
    if (countries.length === 0) return FALLBACK_CURRENCIES;
    const unique = Array.from(
      new Set(countries.map((c) => c.currencyCode).filter(Boolean)),
    ).sort();
    return unique.length > 0 ? unique : FALLBACK_CURRENCIES;
  }, [countries]);

  return { countries, currencies, isLoading, error };
}

export function useAirportSearch(search: string, limit = 15) {
  const [airports, setAirports] = useState<AirportItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const term = search.trim();
    if (term.length < 1) {
      setAirports([]);
      return;
    }

    let active = true;
    const timer = setTimeout(() => {
      setIsLoading(true);
      referenceApi
        .getAirports({ search: term, limit })
        .then((res) => {
          if (active) setAirports(res.data);
        })
        .catch(() => {
          if (active) setAirports([]);
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, limit]);

  return { airports, isLoading };
}

export function useCitySearch(search: string, countryCode?: string, limit = 15) {
  const [cities, setCities] = useState<CityItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const term = search.trim();
    if (term.length < 1 && !countryCode) {
      setCities([]);
      return;
    }

    let active = true;
    const timer = setTimeout(() => {
      setIsLoading(true);
      referenceApi
        .getCities({ search: term || undefined, countryCode, limit })
        .then((res) => {
          if (active) setCities(res.data);
        })
        .catch(() => {
          if (active) setCities([]);
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, countryCode, limit]);

  return { cities, isLoading };
}
