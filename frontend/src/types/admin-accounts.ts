import { PaginatedResponse, PaginationParams } from '@/types/api';
import { AccountStatus, BookingStatus, ProviderType, ReportStatus, ReportTargetType, Role } from '@/types/enums';

export type AccountSortBy =
  | 'createdAt'
  | 'updatedAt'
  | 'email'
  | 'firstName'
  | 'lastName'
  | 'role'
  | 'status'
  | 'lastLoginAt';

export interface ListAccountsQuery extends PaginationParams {
  role?: Role;
  status?: AccountStatus;
  search?: string;
  sortBy?: AccountSortBy;
}

export interface AccountAssignmentInfo {
  id: string;
  providerType: ProviderType;
  providerId: string;
  providerName?: string;
  isActive: boolean;
  providerIsActive?: boolean;
}

export interface AdminAccountItem {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: Role;
  status: AccountStatus;
  isEmailVerified: boolean;
  mustChangePassword: boolean;
  lastLoginAt?: string;
  suspendedAt?: string;
  suspendedReason?: string;
  deactivatedAt?: string;
  assignment?: AccountAssignmentInfo | null;
  createdAt?: string;
  updatedAt?: string;
}

export type PaginatedAccountsResponse = PaginatedResponse<AdminAccountItem>;

export interface CreateModeratorPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: Role.AIRLINE_MODERATOR | Role.HOTEL_MODERATOR;
  providerId: string;
  mustChangePassword?: boolean;
}

export interface ModeratorAssignmentSummary {
  id: string;
  providerType: ProviderType;
  providerId: string;
  providerName: string;
  isActive: boolean;
}

export interface CreateModeratorResponse {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: Role;
  status: AccountStatus;
  isEmailVerified: boolean;
  mustChangePassword: boolean;
  assignment: ModeratorAssignmentSummary;
  createdAt?: string;
  updatedAt?: string;
}

export interface SuspendAccountResponse {
  message: string;
  id: string;
  email: string;
  role: Role;
  status: AccountStatus;
  suspendedAt?: string;
  suspendedReason?: string;
  sessionsRevoked: number;
}

export interface ReactivateAccountResponse {
  message: string;
  id: string;
  email: string;
  role: Role;
  status: AccountStatus;
  failedLoginAttempts: number;
}

export interface AdminResetPasswordResponse {
  message: string;
  userId: string;
  mustChangePassword: boolean;
  sessionsRevoked: number;
}

export interface KnownProviderOption {
  providerId: string;
  providerType: ProviderType;
  providerName: string;
  isActive?: boolean;
}

export interface DashboardReportSummary {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  status: ReportStatus;
  createdAt?: string;
}

export interface DashboardAuditSummary {
  id: string;
  action: string;
  targetType: string;
  targetId?: string;
  actorRole?: string;
  createdAt?: string;
}

export interface AdminDashboardSummary {
  totalAccounts: number;
  suspendedAccounts: number;
  moderatorsTotal: number;
  pendingReportsTotal: number;
  totalBookings: number;
  totalAuditLogs: number;
  recentPendingReports: DashboardReportSummary[];
  recentAuditLogs: DashboardAuditSummary[];
  recentAccounts: AdminAccountItem[];
  partialError?: string;
}

export interface AdminBookingCountResponse {
  total: number;
  data: { id: string; status: BookingStatus }[];
}
