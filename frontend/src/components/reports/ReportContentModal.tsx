'use client';

import Link from 'next/link';
import * as React from 'react';
import { Flag, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { Alert, Badge, Button, ErrorBanner, Input, Modal, Textarea, useToast } from '@/components/ui';
import { ApiError, getErrorMessage } from '@/lib/api/client';
import { reportsApi } from '@/lib/api/reports';
import { ReportTargetType } from '@/types/enums';
import { ReportResponse } from '@/types/reports';

export interface ReportContentModalProps {
  open: boolean;
  onClose: () => void;
  targetType: ReportTargetType;
  targetId: string;
  targetTitle?: string;
  onReported?: (report: ReportResponse) => void;
  onAlreadyReported?: () => void;
}

const TARGET_TYPE_LABELS: Record<ReportTargetType, string> = {
  [ReportTargetType.BLOG_POST]: 'Blog Post',
  [ReportTargetType.COMMENT]: 'Comment',
  [ReportTargetType.ITINERARY]: 'Public Itinerary',
  [ReportTargetType.REVIEW]: 'Hotel Review',
};

const PRESET_REASONS: string[] = [
  'Spam or promotional links',
  'Harassment or abusive language',
  'Misleading or unsafe travel advice',
  'Inappropriate or offensive content',
  'Copyright or privacy violation',
];

const CUSTOM_OPTION = '__custom__';
const MAX_REASON_LENGTH = 200;
const MAX_DETAILS_LENGTH = 2000;
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

export function ReportContentModal({
  open,
  onClose,
  targetType,
  targetId,
  targetTitle,
  onReported,
  onAlreadyReported,
}: ReportContentModalProps) {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const [selectedPreset, setSelectedPreset] = React.useState<string>(PRESET_REASONS[0]);
  const [customReason, setCustomReason] = React.useState('');
  const [details, setDetails] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [conflictMessage, setConflictMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setSelectedPreset(PRESET_REASONS[0]);
      setCustomReason('');
      setDetails('');
      setErrorMessage(null);
      setConflictMessage(null);
    }
  }, [open, targetId, targetType]);

  const effectiveReason =
    selectedPreset === CUSTOM_OPTION ? customReason.trim() : selectedPreset.trim();

  const handleClose = () => {
    if (submitting) return;
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setConflictMessage(null);

    if (!OBJECT_ID_REGEX.test(targetId.trim())) {
      setErrorMessage('Invalid content identifier. Please refresh the page and try again.');
      return;
    }

    if (!effectiveReason) {
      setErrorMessage('Please select or enter a reason for reporting this content.');
      return;
    }
    if (effectiveReason.length > MAX_REASON_LENGTH) {
      setErrorMessage(`Reason must not exceed ${MAX_REASON_LENGTH} characters.`);
      return;
    }

    const trimmedDetails = details.trim();
    if (trimmedDetails.length > MAX_DETAILS_LENGTH) {
      setErrorMessage(`Details must not exceed ${MAX_DETAILS_LENGTH} characters.`);
      return;
    }

    setSubmitting(true);
    try {
      const created = await reportsApi.createReport({
        targetType,
        targetId,
        reason: effectiveReason,
        details: trimmedDetails || undefined,
      });

      toast({
        variant: 'success',
        title: 'Report submitted',
        description: 'Thank you. Our moderation team will review this report shortly.',
      });
      onReported?.(created);
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 409) {
        setConflictMessage(
          err.messages[0] ||
            'You already have a pending report for this content. Our team will review it shortly.',
        );
        onAlreadyReported?.();
      } else {
        setErrorMessage(getErrorMessage(err, 'Could not submit your report. Please try again.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const targetLabel = TARGET_TYPE_LABELS[targetType] ?? 'Content';

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={`Report ${targetLabel}`}
      description={
        targetTitle
          ? `Help keep Passportly safe by telling us why "${targetTitle}" violates guidelines.`
          : 'Help keep Passportly safe and accurate by telling our administrators what is wrong.'
      }
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!isAuthenticated && (
          <Alert variant="warning" title="Sign in required">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>You must be signed in to submit a content report.</span>
              <Link href="/login" className="font-semibold underline underline-offset-2">
                Sign in
              </Link>
            </div>
          </Alert>
        )}

        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-muted/60 px-3 py-2 text-xs text-text-muted">
          <Badge variant="accent">{targetLabel}</Badge>
          <span className="font-mono text-text-subtle">ID: {targetId}</span>
        </div>

        {conflictMessage && (
          <Alert variant="warning" title="Report Already Pending">
            {conflictMessage}
          </Alert>
        )}

        <ErrorBanner title="Could Not Submit Report" message={errorMessage} />

        <div className="space-y-2">
          <p className="text-sm font-medium text-text">
            Reason <span className="text-danger">*</span>
          </p>
          <div className="space-y-2" role="radiogroup" aria-label="Report reason">
            {PRESET_REASONS.map((preset) => {
              const checked = selectedPreset === preset;
              return (
                <label
                  key={preset}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors cursor-pointer ${
                    checked
                      ? 'border-primary bg-primary-soft/50 font-medium text-text'
                      : 'border-border bg-surface text-text-muted hover:bg-surface-muted/50 hover:text-text'
                  }`}
                >
                  <input
                    type="radio"
                    name="report-reason"
                    value={preset}
                    checked={checked}
                    onChange={() => setSelectedPreset(preset)}
                    className="accent-primary"
                  />
                  <span>{preset}</span>
                </label>
              );
            })}

            <label
              className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors cursor-pointer ${
                selectedPreset === CUSTOM_OPTION
                  ? 'border-primary bg-primary-soft/50 font-medium text-text'
                  : 'border-border bg-surface text-text-muted hover:bg-surface-muted/50 hover:text-text'
              }`}
            >
              <input
                type="radio"
                name="report-reason"
                value={CUSTOM_OPTION}
                checked={selectedPreset === CUSTOM_OPTION}
                onChange={() => setSelectedPreset(CUSTOM_OPTION)}
                className="accent-primary"
              />
              <span>Other reason (specify below)</span>
            </label>
          </div>
        </div>

        {selectedPreset === CUSTOM_OPTION && (
          <Input
            label="Custom Reason"
            required
            placeholder="Briefly summarize the issue..."
            maxLength={MAX_REASON_LENGTH}
            value={customReason}
            onChange={(e) => setCustomReason(e.target.value)}
            hint={`${customReason.trim().length}/${MAX_REASON_LENGTH} characters`}
          />
        )}

        <Textarea
          label="Additional Details (Optional)"
          placeholder="Add any context that helps administrators review this report..."
          rows={3}
          maxLength={MAX_DETAILS_LENGTH}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          hint={`${details.trim().length}/${MAX_DETAILS_LENGTH} characters`}
        />

        <Alert variant="info">
          <div className="flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Reports enter the moderation queue for administrator review. Content owners are not notified unless moderation action is taken.
            </span>
          </div>
        </Alert>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="danger"
            isLoading={submitting}
            disabled={!isAuthenticated || Boolean(conflictMessage)}
          >
            <Flag className="h-4 w-4" />
            Submit Report
          </Button>
        </div>
      </form>
    </Modal>
  );
}
