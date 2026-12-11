'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Heart } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button, useToast } from '@/components/ui';
import { blogApi } from '@/lib/api/blog';
import { ApiError, getErrorMessage } from '@/lib/api/client';
import { Role } from '@/types/enums';

export interface LikeButtonProps {
  postId: string;
  initialLikesCount: number;
}

export function LikeButton({ postId, initialLikesCount }: LikeButtonProps) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();

  const [liked, setLiked] = React.useState(false);
  const [likesCount, setLikesCount] = React.useState(initialLikesCount);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    setLikesCount(initialLikesCount);
  }, [initialLikesCount]);

  const revalidatePost = () => {
    void fetch('/api/revalidate/blog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postId }),
    })
      .then(() => router.refresh())
      .catch(() => undefined);
  };

  const canLike = isAuthenticated && user?.role === Role.REGISTERED_USER;

  const handleToggleLike = async () => {
    if (!isAuthenticated) {
      toast({
        variant: 'info',
        title: 'Sign in required',
        description: 'Please sign in as a traveler to like stories.',
      });
      return;
    }

    if (!canLike) {
      toast({
        variant: 'info',
        title: 'Traveler account required',
        description: 'Only registered travelers can like blog posts.',
      });
      return;
    }

    setSubmitting(true);
    try {
      if (liked) {
        const res = await blogApi.unlikePost(postId);
        setLiked(false);
        setLikesCount(res.likesCount);
        revalidatePost();
        toast({
          variant: 'info',
          title: 'Like removed',
          description: 'Removed your like from this story.',
        });
      } else {
        const res = await blogApi.likePost(postId);
        setLiked(true);
        setLikesCount(res.likesCount);
        revalidatePost();
        toast({
          variant: 'success',
          title: 'Story liked',
          description: 'Thanks for appreciating this travel story!',
        });
      }
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 409) {
        setLiked(true);
        toast({
          variant: 'info',
          title: 'Already liked',
          description: 'You previously liked this post. Click again to remove your like.',
        });
      } else {
        toast({
          variant: 'danger',
          title: 'Could not update like',
          description: getErrorMessage(err),
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        type="button"
        variant={liked ? 'accent' : 'outline'}
        size="md"
        isLoading={submitting}
        disabled={isLoading}
        onClick={() => void handleToggleLike()}
        aria-pressed={liked}
      >
        <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />
        <span>{liked ? 'Liked' : 'Like'}</span>
        <span className="rounded-full bg-surface/80 px-2 py-0.5 text-xs font-bold text-text">
          {likesCount}
        </span>
      </Button>

      {!isLoading && !isAuthenticated && (
        <Link
          href={`/login?redirect=${encodeURIComponent(`/blog/${postId}`)}`}
          className="text-xs font-semibold text-primary hover:underline underline-offset-2"
        >
          Sign in to like this story
        </Link>
      )}
    </div>
  );
}
