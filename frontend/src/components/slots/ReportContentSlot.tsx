'use client';

import { Flag } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/ui/ToastProvider';
import { ReportTargetType } from '@/types/enums';

export interface ReportContentSlotProps {
  targetType: ReportTargetType;
  targetId: string;
  label?: string;
}

/**
 * Extension slot for #137 (M2-07 Content Reporting Modal).
 * Blog, Reviews, and Itineraries can mount this slot now; Youssef wires the modal here in #137.
 */
export function ReportContentSlot({
  targetType,
  targetId,
  label = 'Report',
}: ReportContentSlotProps) {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  if (!isAuthenticated) return null;

  return (
    <button
      type="button"
      data-report-type={targetType}
      data-report-id={targetId}
      onClick={() => {
        toast({
          variant: 'info',
          title: 'Report modal pending integration',
          description: `Ready to report ${targetType.toLowerCase()} (${targetId}).`,
        });
      }}
      className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-text-muted transition-colors hover:bg-danger-soft hover:text-danger cursor-pointer"
    >
      <Flag className="h-3.5 w-3.5" />
      <span>{label}</span>
    </button>
  );
}
