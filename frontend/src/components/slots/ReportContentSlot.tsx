'use client';

import { ReportContentButton } from '@/components/reports';
import { ReportTargetType } from '@/types/enums';

export interface ReportContentSlotProps {
  targetType: ReportTargetType;
  targetId: string;
  label?: string;
  targetTitle?: string;
}

/**
 * Extension slot for #137 (M2-07 Content Reporting Modal).
 * Blog, Reviews, and Itineraries mount this slot directly.
 */
export function ReportContentSlot({
  targetType,
  targetId,
  label = 'Report',
  targetTitle,
}: ReportContentSlotProps) {
  return (
    <ReportContentButton
      targetType={targetType}
      targetId={targetId}
      label={label}
      targetTitle={targetTitle}
    />
  );
}
