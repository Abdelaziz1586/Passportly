import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Forgot Password',
  description: 'Request a password reset token for your Passportly account.',
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
