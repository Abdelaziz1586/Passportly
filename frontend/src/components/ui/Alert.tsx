import * as React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

const ALERT_STYLES: Record<AlertVariant, string> = {
  info: 'bg-info-soft border-info-border text-info',
  success: 'bg-success-soft border-success-border text-success',
  warning: 'bg-warning-soft border-warning-border text-warning',
  danger: 'bg-danger-soft border-danger-border text-danger',
};

const ALERT_ICONS: Record<AlertVariant, React.ComponentType<{ className?: string }>> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertCircle,
};

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  title?: string;
}

export function Alert({ variant = 'info', title, className = '', children, ...props }: AlertProps) {
  const Icon = ALERT_ICONS[variant];
  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${ALERT_STYLES[variant]} ${className}`}
      {...props}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className="text-sm leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

export interface ErrorBannerProps {
  message?: string | string[] | null;
  title?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorBanner({ message, title = 'Something went wrong', onRetry, className = '' }: ErrorBannerProps) {
  if (!message || (Array.isArray(message) && message.length === 0)) return null;
  return (
    <Alert variant="danger" title={title} className={className}>
      {Array.isArray(message) ? (
        <ul className="list-disc space-y-0.5 pl-4">
          {message.map((m, i) => (
            <li key={`${i}-${m}`}>{m}</li>
          ))}
        </ul>
      ) : (
        <p>{message}</p>
      )}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 inline-flex text-xs font-semibold underline underline-offset-2 cursor-pointer"
        >
          Try again
        </button>
      )}
    </Alert>
  );
}
