import { ReportStatus, ReportTargetType } from '@/types/enums';

export interface CreateReportPayload {
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  details?: string;
}

export interface ReportResponse {
  id: string;
  reporter: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  details?: string;
  status: ReportStatus;
  createdAt?: string;
  updatedAt?: string;
}
