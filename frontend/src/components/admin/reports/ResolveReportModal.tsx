'use client';

import * as React from 'react';
import { CheckCircle2, EyeOff, Trash2 } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  ErrorBanner,
  Modal,
  Select,
  Textarea,
  useToast,
} from '@/components/ui';
import {
  adminModerationApi,
  getTargetTypeLabel,
} from '@/lib/api/admin-moderation';
import { getErrorMessage } from '@/lib/api/client';
import { ReportStatus } from '@/types/enums';
import { AdminReportItem, ReportResolutionStatus } from '@/types/admin-moderation';

export interface ResolveReportModalProps {
  report: AdminReportItem | null;
  initialAction?: ReportResolutionStatus;
  onClose: () => void;
  onResolved: (reportId: string) => void;
}

const MAX_NOTES_LENGTH = 1000;

export function ResolveReportModal({
  report,
  initialAction = ReportStatus.DISMISSED,
  onClose,
  onResolved,
}: ResolveReportModalProps) {
  const { toast } = useToast();

  const [decision, setDecision] = React.useState<ReportResolutionStatus>(initialAction);
  const [notes, setNotes] = React.useState('');
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (report) {
      setDecision(initialAction);
      setNotes('');
      setConfirmOpen(false);
      setErrorMessage(null);
    }
  }, [report, initialAction]);

  if (!report) return null;

  const isDestructive =
    decision === ReportStatus.CONTENT_HIDDEN || decision === ReportStatus.CONTENT_DELETED;

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (notes.trim().length > MAX_NOTES_LENGTH) {
      setErrorMessage(`Resolution notes must not exceed ${MAX_NOTES_LENGTH} characters.`);
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmResolve = async () => {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await adminModerationApi.resolveReport(report.id, {
        status: decision,
        resolutionNotes: notes.trim() || undefined,
      });

      toast({
        variant: 'success',
        title: 'Report resolved',
        description:
          decision === ReportStatus.DISMISSED
            ? 'Report dismissed and reporter notified.'
            : decision === ReportStatus.CONTENT_HIDDEN
              ? 'Content hidden from public view; owner and reporter notified.'
              : 'Content permanently deleted; owner and reporter notified.',
      });
      setConfirmOpen(false);
      onResolved(report.id);
      onClose();
    } catch (err) {
      setConfirmOpen(false);
      setErrorMessage(getErrorMessage(err, 'Could not resolve report.'));
    } finally {
      setSubmitting(false);
    }
  };

  const decisionLabel =
    decision === ReportStatus.DISMISSED
      ? 'Dismiss Report'
      : decision === ReportStatus.CONTENT_HIDDEN
        ? 'Hide Reported Content'
        : 'Delete Reported Content';

  const confirmDescription =
    decision === ReportStatus.DISMISSED
      ? 'Dismiss this report and leave the reported content visible? The reporter will be notified.'
      : decision === ReportStatus.CONTENT_HIDDEN
        ? `Hide this ${getTargetTypeLabel(report.targetType).toLowerCase()} from public views? If it is a hotel review, hotel ratings will be recalculated. Both the owner and reporter will be notified.`
        : `Permanently delete this ${getTargetTypeLabel(report.targetType).toLowerCase()} and cascade any dependent records (such as blog comments/likes or itinerary items)? This cannot be undone.`;

  return (
    <>
      <Modal
        open={Boolean(report) && !confirmOpen}
        onClose={() => {
          if (!submitting) onClose();
        }}
        title="Resolve Content Report"
        description="Choose a moderation decision and record optional notes."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleRequestSubmit} className="space-y-4">
          <div className="space-y-1.5 rounded-lg border border-border bg-surface-muted/50 p-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent">{getTargetTypeLabel(report.targetType)}</Badge>
              <span className="font-mono text-text-subtle">Target: {report.targetId}</span>
            </div>
            <p className="text-sm font-semibold text-text">{report.reason}</p>
            {report.details && <p className="text-text-muted">{report.details}</p>}
          </div>

          <ErrorBanner title="Could Not Resolve Report" message={errorMessage} />

          <Select
            label="Moderation Action"
            required
            value={decision}
            onChange={(e) => setDecision(e.target.value as ReportResolutionStatus)}
            options={[
              {
                value: ReportStatus.DISMISSED,
                label: 'Dismiss Report (no content action)',
              },
              {
                value: ReportStatus.CONTENT_HIDDEN,
                label: 'Hide Content (sets isHidden = true)',
              },
              {
                value: ReportStatus.CONTENT_DELETED,
                label: 'Delete Content Permanently (cascades related records)',
              },
            ]}
          />

          {decision === ReportStatus.CONTENT_HIDDEN && (
            <Alert variant="warning" title="Hiding Content">
              <div className="flex items-start gap-2">
                <EyeOff className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Hides the content from public listing/detail endpoints and notifies both the content author and the reporter.
                </span>
              </div>
            </Alert>
          )}

          {decision === ReportStatus.CONTENT_DELETED && (
            <Alert variant="danger" title="Permanent Deletion Warning">
              <div className="flex items-start gap-2">
                <Trash2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Permanently deletes the content and cascades dependent records (e.g., post comments/likes, itinerary activities/budgets, or recalculates hotel review ratings).
                </span>
              </div>
            </Alert>
          )}

          <Textarea
            label="Resolution Notes (Optional)"
            placeholder="Record moderation rationale for the audit log..."
            rows={3}
            maxLength={MAX_NOTES_LENGTH}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            hint={`${notes.trim().length}/${MAX_NOTES_LENGTH} characters`}
          />

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={isDestructive ? 'danger' : 'primary'}
            >
              {decision === ReportStatus.DISMISSED ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : decision === ReportStatus.CONTENT_HIDDEN ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              {decisionLabel}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          if (!submitting) setConfirmOpen(false);
        }}
        onConfirm={handleConfirmResolve}
        title={`Confirm: ${decisionLabel}`}
        description={confirmDescription}
        confirmLabel={decisionLabel}
        variant={isDestructive ? 'danger' : 'primary'}
        isLoading={submitting}
      />
    </>
  );
}
