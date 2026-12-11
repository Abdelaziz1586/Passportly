import { apiFetch } from '@/lib/api/client';
import {
  DeactivateAccountResponse,
  UpdateProfilePayload,
  UserProfileResponse,
} from '@/types/auth';

export const usersApi = {
  getMyProfile(): Promise<UserProfileResponse> {
    return apiFetch<UserProfileResponse>('/users/me', {
      method: 'GET',
    });
  },

  updateMyProfile(payload: UpdateProfilePayload): Promise<UserProfileResponse> {
    return apiFetch<UserProfileResponse>('/users/me', {
      method: 'PATCH',
      body: payload,
    });
  },

  deactivateMyAccount(): Promise<DeactivateAccountResponse> {
    return apiFetch<DeactivateAccountResponse>('/users/me', {
      method: 'DELETE',
    });
  },
};
