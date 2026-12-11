import * as React from 'react';
import Link from 'next/link';
import { Compass } from 'lucide-react';
import { Card } from '@/components/ui';
import { BRAND } from '@/config/theme';

export interface AuthCardShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthCardShell({ title, subtitle, children, footer }: AuthCardShellProps) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col justify-center py-8 sm:py-12">
      <div className="mb-6 text-center">
        <Link href="/" className="inline-flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Compass className="h-5 w-5" />
          </span>
          <span className="text-xl font-bold tracking-tight text-text">{BRAND.name}</span>
        </Link>
        <h1 className="mt-4 text-2xl font-bold text-text">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-text-muted">{subtitle}</p>}
      </div>

      <Card>{children}</Card>

      {footer && <div className="mt-5 text-center text-sm text-text-muted">{footer}</div>}
    </div>
  );
}
