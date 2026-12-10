import { apiFetch } from '@/lib/api/client';

export interface AirlineBaggagePolicy {
  carryOnBagsIncluded: number;
  carryOnMaxWeightKg: number;
  checkedBagsIncluded: number;
  checkedBagMaxWeightKg: number;
  extraBagFee: number;
  maxExtraBagsPerPassenger?: number;
  overweightFeePerKg?: number;
  currency: string;
}

export interface AirlineCancellationTier {
  daysBeforeDeparture: number;
  refundPercentage: number;
}

export interface ManagedAirlineProfile {
  id: string;
  name: string;
  iataCode: string;
  icaoCode?: string | null;
  logoUrl?: string | null;
  description?: string | null;
  isActive: boolean;
  baggagePolicy: AirlineBaggagePolicy;
  cancellationPolicy: {
    tiers: AirlineCancellationTier[] | null;
  };
}

export interface UpdateAirlineProfilePayload {
  name: string;
  iataCode: string;
  logo?: File | null;
}

export interface UpdateBaggagePolicyPayload {
  carryOnBagsIncluded: number;
  carryOnMaxWeightKg: number;
  checkedBagsIncluded: number;
  checkedBagMaxWeightKg: number;
  extraBagFee: number;
  maxExtraBagsPerPassenger: number;
  overweightFeePerKg?: number;
  currency: string;
}

export interface UpdateCancellationPolicyPayload {
  tiers: AirlineCancellationTier[];
}

export const MAX_AIRLINE_LOGO_BYTES = 5 * 1024 * 1024;

export function validateAirlineLogoFile(file: File): string | null {
  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    return 'Airline logo must be a JPG or PNG image.';
  }
  if (file.size < 1 || file.size > MAX_AIRLINE_LOGO_BYTES) {
    return 'Airline logo must be non-empty and at most 5 MB.';
  }
  return null;
}

export const airlineProfileApi = {
  get(id: string): Promise<ManagedAirlineProfile> {
    return apiFetch<ManagedAirlineProfile>(`/airlines/${encodeURIComponent(id)}`);
  },

  updateProfile(id: string, payload: UpdateAirlineProfilePayload): Promise<ManagedAirlineProfile> {
    if (payload.logo) {
      const formData = new FormData();
      formData.append('name', payload.name);
      formData.append('iataCode', payload.iataCode);
      formData.append('logo', payload.logo);
      return apiFetch<ManagedAirlineProfile>(`/airlines/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: formData,
      });
    }

    return apiFetch<ManagedAirlineProfile>(`/airlines/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: {
        name: payload.name,
        iataCode: payload.iataCode,
      },
    });
  },

  updateBaggagePolicy(
    id: string,
    payload: UpdateBaggagePolicyPayload,
  ): Promise<ManagedAirlineProfile> {
    return apiFetch<ManagedAirlineProfile>(`/airlines/${encodeURIComponent(id)}/baggage-policy`, {
      method: 'PUT',
      body: payload,
    });
  },

  updateCancellationPolicy(
    id: string,
    payload: UpdateCancellationPolicyPayload,
  ): Promise<ManagedAirlineProfile> {
    return apiFetch<ManagedAirlineProfile>(
      `/airlines/${encodeURIComponent(id)}/cancellation-policy`,
      {
        method: 'PUT',
        body: payload,
      },
    );
  },
};
