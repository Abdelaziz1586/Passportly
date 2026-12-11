import { AccountStatus, ProviderType, Role } from '@/types/enums';

export interface SafeUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  avatarUrl?: string;
  bio?: string;
  nationality?: string;
  preferredCurrency: string;
  role: Role;
  status: AccountStatus;
  isEmailVerified: boolean;
  emailNotificationsEnabled?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthMeResponse extends SafeUser {
  mustChangePassword: boolean;
  lastLoginAt?: string;
  assignedProviderId?: string;
  assignedProviderType?: ProviderType | 'airline' | 'hotel';
}

export interface ModeratorAssignmentSummary {
  id: string;
  providerType: ProviderType;
  providerId?: string;
  airlineId?: string;
  hotelId?: string;
  assignedBy: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserProfileResponse extends SafeUser {
  mustChangePassword: boolean;
  lastLoginAt?: string;
  suspendedAt?: string;
  suspendedReason?: string;
  deactivatedAt?: string;
  moderatorAssignment?: ModeratorAssignmentSummary | null;
}

export interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  nationality?: string;
  preferredCurrency?: string;
  emailNotificationsEnabled?: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  user: SafeUser;
  mustChangePassword: boolean;
}

export interface LogoutResponse {
  message: string;
}

export interface VerifyEmailResponse {
  message: string;
  isEmailVerified: boolean;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
}

export interface ResetPasswordPayload {
  passwordResetToken?: string;
  token?: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  message: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  revokeOtherSessions?: boolean;
}

export interface ChangePasswordResponse {
  message: string;
  mustChangePassword: boolean;
}

export interface UpdateProfilePayload {
  firstName?: string;
  lastName?: string;
  phone?: string;
  avatarUrl?: string;
  bio?: string;
  nationality?: string;
  preferredCurrency?: string;
  emailNotificationsEnabled?: boolean;
}

export interface DeactivateAccountResponse {
  message: string;
  status: AccountStatus;
}
