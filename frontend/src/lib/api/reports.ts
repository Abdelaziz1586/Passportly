import { apiFetch } from '@/lib/api/client';
import { CreateReportPayload, ReportResponse } from '@/types/reports';

export const reportsApi = {
  createReport(payload: CreateReportPayload): Promise<ReportResponse> {
    const reason = payload.reason.trim();
    const trimmedDetails = payload.details?.trim();

    return apiFetch<ReportResponse>('/reports', {
      method: 'POST',
      body: {
        targetType: payload.targetType,
        targetId: payload.targetId.trim(),
        reason,
        ...(trimmedDetails ? { details: trimmedDetails } : {}),
      },
    });
  },
};
