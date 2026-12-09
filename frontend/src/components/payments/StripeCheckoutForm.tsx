'use client';

import * as React from 'react';
import { PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { Lock } from 'lucide-react';
import { Button, ErrorBanner } from '@/components/ui';
import { formatMoney } from '@/lib/api/bookings';

export interface StripeCheckoutFormProps {
  amount: number;
  currency: string;
  disabled?: boolean;
  onPaymentSubmitted: () => Promise<void> | void;
  onStripeError?: (message: string) => void;
}

export function StripeCheckoutForm({
  amount,
  currency,
  disabled = false,
  onPaymentSubmitted,
  onStripeError,
}: StripeCheckoutFormProps) {
  const stripe = useStripe();
  const elements = useElements();

  const [isConfirming, setIsConfirming] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements || disabled) return;

    setIsConfirming(true);
    setErrorMessage(null);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: window.location.href,
      },
      redirect: 'if_required',
    });

    if (error) {
      const msg = error.message || 'Payment could not be completed. Please try again.';
      setErrorMessage(msg);
      onStripeError?.(msg);
      setIsConfirming(false);
      return;
    }

    await onPaymentSubmitted();
    setIsConfirming(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <ErrorBanner message={errorMessage} title="Card authorization failed" />

      <div className="rounded-xl border border-border bg-bg p-4">
        <PaymentElement />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-xs text-text-muted">
          <Lock className="h-3.5 w-3.5 text-primary" />
          Encrypted by Stripe Elements (Test Mode). Card details never touch Passportly servers.
        </p>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={isConfirming}
          disabled={!stripe || !elements || disabled}
        >
          Pay {formatMoney(amount, currency)}
        </Button>
      </div>
    </form>
  );
}
