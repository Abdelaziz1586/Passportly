'use client';

import { Badge, Button, Modal } from '@/components/ui';
import {
  formatAuditActorDisplay,
  formatModerationDateTime,
  getAuditActionVariant,
} from '@/lib/api/admin-moderation';
import { AuditLogItem } from '@/types/admin-moderation';

export interface AuditLogDetailsModalProps {
  log: AuditLogItem | null;
  onClose: () => void;
}

export function AuditLogDetailsModal({ log, onClose }: AuditLogDetailsModalProps) {
  if (!log) return null;

  const actor = formatAuditActorDisplay(log.actor);

  return (
    <Modal
      open={Boolean(log)}
      onClose={onClose}
      title="Audit Log Record"
      description="Immutable administrative audit trail details"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-muted/50 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={getAuditActionVariant(log.action)}>{log.action}</Badge>
            <Badge variant="neutral">{log.targetType}</Badge>
          </div>
          <span className="text-xs text-text-subtle">
            {formatModerationDateTime(log.createdAt)}
          </span>
        </div>

        <dl className="grid gap-2 rounded-lg border border-border p-3 text-xs sm:grid-cols-2">
          <div>
            <dt className="text-text-subtle">Actor</dt>
            <dd className="mt-0.5 font-medium text-text">
              {actor.name} {actor.email ? `(${actor.email})` : ''}
            </dd>
          </div>
          <div>
            <dt className="text-text-subtle">Actor Role</dt>
            <dd className="mt-0.5 font-medium text-text">{log.actorRole || '—'}</dd>
          </div>
          <div>
            <dt className="text-text-subtle">Actor ID</dt>
            <dd className="mt-0.5 font-mono text-text">{actor.id || '—'}</dd>
          </div>
          <div>
            <dt className="text-text-subtle">Target ID</dt>
            <dd className="mt-0.5 font-mono text-text">{log.targetId || '—'}</dd>
          </div>
          <div>
            <dt className="text-text-subtle">IP Address</dt>
            <dd className="mt-0.5 font-mono text-text">{log.ipAddress || '—'}</dd>
          </div>
          <div>
            <dt className="text-text-subtle">Log ID</dt>
            <dd className="mt-0.5 font-mono text-text">{log.id}</dd>
          </div>
        </dl>

        {log.details && Object.keys(log.details).length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-text">Event Metadata</p>
            <pre className="max-h-64 overflow-auto rounded-lg border border-border bg-surface-muted p-3 font-mono text-xs text-text">
              {JSON.stringify(log.details, null, 2)}
            </pre>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}
