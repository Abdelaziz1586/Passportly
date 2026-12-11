import { apiFetch } from '@/lib/api/client';
import type { AdminAnalyticsResponse } from '@/types/admin-analytics';

export const adminAnalyticsApi = {
  getAnalytics(days = 30): Promise<AdminAnalyticsResponse> {
    return apiFetch<AdminAnalyticsResponse>('/admin/analytics', {
      method: 'GET',
      query: { days },
    });
  },
};
