import type { Metadata } from 'next';
import { RegisterForm } from '@/components/auth/RegisterForm';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Create Account',
  description: 'Register a new traveler account on Passportly.',
};

export default function RegisterPage() {
  return <RegisterForm />;
}
