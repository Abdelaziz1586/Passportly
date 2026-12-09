'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button, Card, PageLoading } from '@/components/ui';
import { getDefaultHomeForRole } from '@/config/navigation';
import { getRoleLabel } from '@/config/theme';
import { Role } from '@/types/enums';

export interface RequireAuthProps {
  children: React.ReactNode;
  allowedRoles?: Role[];
}

/**
 * Client-side UX route guard. Backend JwtAuthGuard & RolesGuard remain authoritative.
 */
export function RequireAuth({ children, allowedRoles }: RequireAuthProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  React.useEffect(() => {
    if (!isLoading && !user) {
      const target = pathname ? `/login?redirect=${encodeURIComponent(pathname)}` : '/login';
      router.replace(target);
    }
  }, [isLoading, user, pathname, router]);

  if (isLoading) {
    return <PageLoading message="Checking your session..." />;
  }

  if (!user) {
    return <PageLoading message="Redirecting to login..." />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-lg py-12">
        <Card className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold text-text">Access Restricted</h1>
          <p className="mt-2 text-sm text-text-muted">
            Your current role (<span className="font-medium text-text">{getRoleLabel(user.role)}</span>) does not have permission to view this page.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link href={getDefaultHomeForRole(user.role)}>
              <Button variant="primary">Go to My Portal</Button>
            </Link>
            <Link href="/">
              <Button variant="outline">Back Home</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
