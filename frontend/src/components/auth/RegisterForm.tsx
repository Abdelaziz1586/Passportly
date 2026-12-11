'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Check, Circle, UserPlus } from 'lucide-react';
import { AuthCardShell } from '@/components/layout/AuthCardShell';
import { Button, ErrorBanner, Input, Select, useToast } from '@/components/ui';
import { useCountries } from '@/hooks/useReferenceData';
import { authApi } from '@/lib/api/auth';
import { ApiError, getErrorMessage } from '@/lib/api/client';
import { checkPasswordStrength } from '@/lib/validation';
import { RegisterPayload } from '@/types/auth';

export function RegisterForm() {
  const router = useRouter();
  const { toast } = useToast();
  const { currencies } = useCountries();

  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [nationality, setNationality] = React.useState('');
  const [preferredCurrency, setPreferredCurrency] = React.useState('USD');

  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | string[] | null>(null);

  const strength = checkPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!strength.isValid) {
      setErrorMessage(
        'Password must be 8–128 characters with uppercase, lowercase, a number, and a special character.',
      );
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    const payload: RegisterPayload = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim().toLowerCase(),
      password,
      ...(phone.trim() ? { phone: phone.trim() } : {}),
      ...(nationality.trim() ? { nationality: nationality.trim().toUpperCase() } : {}),
      ...(preferredCurrency ? { preferredCurrency: preferredCurrency.trim().toUpperCase() } : {}),
    };

    setSubmitting(true);
    try {
      await authApi.register(payload);
      toast({
        variant: 'success',
        title: 'Account created',
        description: 'You can now sign in with your credentials.',
      });
      router.push('/login?registered=1');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.messages);
      } else {
        setErrorMessage(getErrorMessage(err, 'Registration failed.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const ruleItems = [
    { label: 'At least 8 characters', ok: strength.minLength },
    { label: 'Uppercase letter (A-Z)', ok: strength.hasUppercase },
    { label: 'Lowercase letter (a-z)', ok: strength.hasLowercase },
    { label: 'Number (0-9)', ok: strength.hasDigit },
    { label: 'Special character (!@#$...)', ok: strength.hasSpecial },
  ];

  return (
    <AuthCardShell
      title="Create your Passportly account"
      subtitle="Join as a traveler to book flights, reserve stays, plan itineraries, and publish stories."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        <ErrorBanner title="Registration Error" message={errorMessage} />

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="First name"
              placeholder="Abdelaziz"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              maxLength={100}
              required
            />
            <Input
              label="Last name"
              placeholder="Mohamed"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              maxLength={100}
              required
            />
          </div>

          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="traveler@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={255}
            required
          />

          <div className="space-y-2">
            <Input
              label="Password"
              type="password"
              autoComplete="new-password"
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <ul className="grid grid-cols-1 gap-1 rounded-lg border border-border bg-surface-muted p-3 text-xs sm:grid-cols-2">
              {ruleItems.map((rule) => (
                <li
                  key={rule.label}
                  className={`flex items-center gap-1.5 ${
                    rule.ok ? 'font-medium text-success' : 'text-text-subtle'
                  }`}
                >
                  {rule.ok ? (
                    <Check className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Circle className="h-3 w-3 shrink-0" />
                  )}
                  <span>{rule.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <Input
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={
              confirmPassword && password !== confirmPassword
                ? 'Passwords do not match'
                : undefined
            }
            required
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Phone (optional)"
              type="tel"
              placeholder="+201001234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={30}
            />
            <Input
              label="Nationality (optional)"
              placeholder="EG"
              value={nationality}
              onChange={(e) => setNationality(e.target.value)}
              maxLength={64}
            />
          </div>

          <Select
            label="Preferred currency"
            value={preferredCurrency}
            onChange={(e) => setPreferredCurrency(e.target.value)}
            options={currencies.map((code) => ({ value: code, label: code }))}
          />

          <Button type="submit" variant="primary" size="lg" fullWidth isLoading={submitting}>
            <UserPlus className="h-4 w-4" />
            Create Account
          </Button>
        </form>
      </div>
    </AuthCardShell>
  );
}
