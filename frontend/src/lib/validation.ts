export interface PasswordRuleCheck {
  minLength: boolean;
  hasLowercase: boolean;
  hasUppercase: boolean;
  hasDigit: boolean;
  hasSpecial: boolean;
  isValid: boolean;
}

export function checkPasswordStrength(password: string): PasswordRuleCheck {
  const minLength = password.length >= 8 && password.length <= 128;
  const hasLowercase = /[a-z]/.test(password);
  const hasUppercase = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9\s]/.test(password);

  return {
    minLength,
    hasLowercase,
    hasUppercase,
    hasDigit,
    hasSpecial,
    isValid: minLength && hasLowercase && hasUppercase && hasDigit && hasSpecial,
  };
}

export function isValidAvatarUrlInput(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return /^(https?:\/\/\S+|\/uploads\/\S+)$/i.test(trimmed);
}

/**
 * Prevents open-redirect vulnerabilities on `?redirect=` parameters.
 */
export function getSafeRedirectPath(raw: string | null | undefined, fallback = '/'): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return fallback;
  }
  return trimmed;
}
