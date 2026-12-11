import { apiFetch } from '@/lib/api/client';
import {
  AuthMeResponse,
  ChangePasswordPayload,
  ChangePasswordResponse,
  ForgotPasswordPayload,
  ForgotPasswordResponse,
  LoginPayload,
  LoginResponse,
  LogoutResponse,
  RegisterPayload,
  ResetPasswordPayload,
  ResetPasswordResponse,
  SafeUser,
  VerifyEmailResponse,
} from '@/types/auth';

export const authApi = {
  register(payload: RegisterPayload): Promise<SafeUser> {
    return apiFetch<SafeUser>('/auth/register', {
      method: 'POST',
      body: payload,
    });
  },

  login(payload: LoginPayload): Promise<LoginResponse> {
    return apiFetch<LoginResponse>('/auth/login', {
      method: 'POST',
      body: payload,
    });
  },

  logout(): Promise<LogoutResponse> {
    return apiFetch<LogoutResponse>('/auth/logout', {
      method: 'POST',
    });
  },

  me(): Promise<AuthMeResponse> {
    return apiFetch<AuthMeResponse>('/auth/me', {
      method: 'GET',
    });
  },

  changePassword(payload: ChangePasswordPayload): Promise<ChangePasswordResponse> {
    return apiFetch<ChangePasswordResponse>('/auth/change-password', {
      method: 'PATCH',
      body: payload,
    });
  },

  verifyEmail(token: string): Promise<VerifyEmailResponse> {
    return apiFetch<VerifyEmailResponse>('/auth/verify-email', {
      method: 'GET',
      query: { token },
    });
  },

  forgotPassword(payload: ForgotPasswordPayload): Promise<ForgotPasswordResponse> {
    return apiFetch<ForgotPasswordResponse>('/auth/forgot-password', {
      method: 'POST',
      body: payload,
    });
  },

  resetPassword(payload: ResetPasswordPayload): Promise<ResetPasswordResponse> {
    return apiFetch<ResetPasswordResponse>('/auth/reset-password', {
      method: 'POST',
      body: payload,
    });
  },
};
