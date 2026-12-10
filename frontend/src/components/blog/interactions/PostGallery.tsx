'use client';

import * as React from 'react';
import { Expand } from 'lucide-react';
import { Modal } from '@/components/ui';
import { resolveAssetUrl } from '@/lib/api/client';
import { BlogMediaItem } from '@/types/blog';

export interface PostGalleryProps {
  title: string;
  images: BlogMediaItem[];
}

export function PostGallery({ title, images }: PostGalleryProps) {
  const [selectedUrl, setSelectedUrl] = React.useState<string | null>(null);

  if (!images || images.length === 0) {
    return null;
  }

  return (
    <>
      <div
        className={`grid gap-3 ${
          images.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {images.map((image, idx) => {
          const resolved = resolveAssetUrl(image.url);
          if (!resolved) return null;
          return (
            <button
              key={image.id || `${image.filename}-${idx}`}
              type="button"
              onClick={() => setSelectedUrl(resolved)}
              className="group relative overflow-hidden rounded-xl border border-border bg-surface-muted text-left cursor-pointer"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolved}
                alt={`${title} photo ${idx + 1}`}
                className="h-64 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] sm:h-72"
              />
              <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-md bg-surface/90 px-2.5 py-1 text-xs font-medium text-text shadow-sm">
                <Expand className="h-3.5 w-3.5" />
                View
              </span>
            </button>
          );
        })}
      </div>

      <Modal
        open={Boolean(selectedUrl)}
        onClose={() => setSelectedUrl(null)}
        title={title}
        maxWidthClass="max-w-4xl"
      >
        {selectedUrl && (
          <div className="overflow-hidden rounded-lg border border-border bg-surface-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedUrl}
              alt={title}
              className="max-h-[75vh] w-full object-contain"
            />
          </div>
        )}
      </Modal>
    </>
  );
}
