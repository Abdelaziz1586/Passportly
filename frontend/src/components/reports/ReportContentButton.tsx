'use client';

import * as React from 'react';
import { Check, Flag } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { ReportContentModal } from '@/components/reports/ReportContentModal';
import { ReportTargetType } from '@/types/enums';
import { ReportResponse } from '@/types/reports';

export interface ReportContentButtonProps {
  targetType: ReportTargetType;
  targetId: string;
  label?: string;
  targetTitle?: string;
  className?: string;
  hideWhenUnauthenticated?: boolean;
  onReported?: (report: ReportResponse) => void;
}

export function ReportContentButton({
  targetType,
  targetId,
  label = 'Report',
  targetTitle,
  className = '',
  hideWhenUnauthenticated = true,
  onReported,
}: ReportContentButtonProps) {
  const { isAuthenticated } = useAuth();
  const [modalOpen, setModalOpen] = React.useState(false);
  const [reported, setReported] = React.useState(false);

  React.useEffect(() => {
    setReported(false);
  }, [targetId, targetType]);

  if (hideWhenUnauthenticated && !isAuthenticated) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        data-report-type={targetType}
        data-report-id={targetId}
        disabled={reported}
        onClick={() => setModalOpen(true)}
        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
          reported
            ? 'bg-warning-soft text-warning cursor-default'
            : 'text-text-muted hover:bg-danger-soft hover:text-danger cursor-pointer'
        } ${className}`}
      >
        {reported ? <Check className="h-3.5 w-3.5" /> : <Flag className="h-3.5 w-3.5" />}
        <span>{reported ? 'Reported' : label}</span>
      </button>

      <ReportContentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        targetType={targetType}
        targetId={targetId}
        targetTitle={targetTitle}
        onAlreadyReported={() => setReported(true)}
        onReported={(report) => {
          setReported(true);
          onReported?.(report);
        }}
      />
    </>
  );
}
