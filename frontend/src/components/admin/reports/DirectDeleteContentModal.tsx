'use client';

import * as React from 'react';
import { Trash2 } from 'lucide-react';
import {
  Alert,
  Button,
  ConfirmDialog,
  ErrorBanner,
  Input,
  Modal,
  Select,
  useToast,
} from '@/components/ui';
import { adminModerationApi } from '@/lib/api/admin-moderation';
import { getErrorMessage } from '@/lib/api/client';
import { DirectContentSlug } from '@/types/admin-moderation';

export interface DirectDeleteContentModalProps {
  open: boolean;
  onClose: () => void;
  onDeleted: () => void;
}

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

const CONTENT_TYPE_OPTIONS: { value: DirectContentSlug; label: string }[] = [
  { value: 'blog_post', label: 'Blog Post (blog_post)' },
  { value: 'comment', label: 'Blog Comment (comment)' },
  { value: 'itinerary', label: 'Itinerary (itinerary)' },
  { value: 'review', label: 'Hotel Review (review)' },
];

export function DirectDeleteContentModal({
  open,
  onClose,
  onDeleted,
}: DirectDeleteContentModalProps) {
  const { toast } = useToast();

  const [contentType, setContentType] = React.useState<DirectContentSlug>('blog_post');
  const [contentId, setContentId] = React.useState('');
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setContentType('blog_post');
      setContentId('');
      setConfirmOpen(false);
      setErrorMessage(null);
    }
  }, [open]);

  const handleRequestDelete = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!OBJECT_ID_REGEX.test(contentId.trim())) {
      setErrorMessage('Content ID must be a valid 24-character MongoDB ObjectId.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await adminModerationApi.deleteContent(contentType, contentId.trim());
      toast({
        variant: 'success',
        title: 'Content deleted',
        description: `${res.message} (${res.resolvedPendingReports} pending report(s) auto-resolved).`,
      });
      setConfirmOpen(false);
      onDeleted();
      onClose();
    } catch (err) {
      setConfirmOpen(false);
      setErrorMessage(getErrorMessage(err, 'Could not delete target content.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Modal
        open={open && !confirmOpen}
        onClose={() => {
          if (!submitting) onClose();
        }}
        title="Direct Content Deletion"
        description="Remove inappropriate content directly by type and ID, even without an open report."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleRequestDelete} className="space-y-4">
          <Alert variant="danger" title="Irreversible Cascading Action">
            Deleting content directly cascades dependent records (comments/likes, itinerary items, or hotel rating recalculation), resolves matching pending reports, notifies the owner, and creates a CONTENT_DELETED audit log.
          </Alert>

          <ErrorBanner title="Deletion Failed" message={errorMessage} />

          <Select
            label="Content Type"
            required
            value={contentType}
            onChange={(e) => setContentType(e.target.value as DirectContentSlug)}
            options={CONTENT_TYPE_OPTIONS}
          />

          <Input
            label="Content ObjectId"
            required
            placeholder="24-character MongoDB ObjectId"
            value={contentId}
            onChange={(e) => setContentId(e.target.value)}
          />

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" variant="danger">
              <Trash2 className="h-4 w-4" />
              Delete Content
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          if (!submitting) setConfirmOpen(false);
        }}
        onConfirm={handleConfirmDelete}
        title="Confirm Permanent Content Deletion"
        description={`Are you sure you want to permanently delete ${contentType} (${contentId.trim()})? All dependent records will be cascaded and matching pending reports will be marked CONTENT_DELETED.`}
        confirmLabel="Permanently Delete"
        variant="danger"
        isLoading={submitting}
      />
    </>
  );
}
