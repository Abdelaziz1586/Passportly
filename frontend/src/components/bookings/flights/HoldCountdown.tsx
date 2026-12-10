'use client';

import * as React from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

export interface HoldCountdownProps {
  expiresAt: string;
  onExpire?: () => void;
  label?: string;
}

function getRemainingSeconds(expiresAt: string): number {
  const target = new Date(expiresAt).getTime();
  if (Number.isNaN(target)) return 0;
  return Math.max(0, Math.floor((target - Date.now()) / 1000));
}

export function HoldCountdown({
  expiresAt,
  onExpire,
  label = 'Seat hold expires in',
}: HoldCountdownProps) {
  const [remaining, setRemaining] = React.useState<number>(() => getRemainingSeconds(expiresAt));
  const expiredNotifiedRef = React.useRef(false);

  React.useEffect(() => {
    expiredNotifiedRef.current = false;
    setRemaining(getRemainingSeconds(expiresAt));

    const timer = window.setInterval(() => {
      const next = getRemainingSeconds(expiresAt);
      setRemaining(next);
      if (next <= 0) {
        window.clearInterval(timer);
        if (!expiredNotifiedRef.current) {
          expiredNotifiedRef.current = true;
          onExpire?.();
        }
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [expiresAt, onExpire]);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const isExpired = remaining <= 0;
  const isUrgent = !isExpired && remaining <= 120;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
        isExpired
          ? 'border-danger-border bg-danger-soft text-danger'
          : isUrgent
            ? 'border-warning-border bg-warning-soft text-warning'
            : 'border-primary/25 bg-primary-soft text-primary'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isExpired || isUrgent ? (
          <AlertTriangle className="h-4 w-4 shrink-0" />
        ) : (
          <Clock className="h-4 w-4 shrink-0" />
        )}
        <span className="font-medium">
          {isExpired ? 'Hold expired — reserved inventory has been released' : label}
        </span>
      </div>
      <span className="font-mono text-base font-bold tracking-wider">{formatted}</span>
    </div>
  );
}
