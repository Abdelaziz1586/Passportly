'use client';

import * as React from 'react';
import { Bookmark } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button, useToast } from '@/components/ui';
import { getErrorMessage } from '@/lib/api/client';
import { favouritesApi } from '@/lib/api/favourites';
import { FavouriteTargetType, Role } from '@/types/enums';

export interface FavouriteButtonProps {
  targetType: FavouriteTargetType;
  targetId: string;
  size?: 'sm' | 'md';
  label?: string;
}

export function FavouriteButton({
  targetType,
  targetId,
  size = 'sm',
  label = 'Save',
}: FavouriteButtonProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();

  const [saved, setSaved] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const isTraveler = isAuthenticated && user?.role === Role.REGISTERED_USER;

  React.useEffect(() => {
    if (!isTraveler || !targetId) {
      setSaved(false);
      return;
    }
    let active = true;
    favouritesApi
      .check(targetType, [targetId])
      .then((res) => {
        if (active) {
          setSaved(res.favouritedIds.includes(targetId));
        }
      })
      .catch(() => {
        // Silent fallback so detail pages never fail
      });
    return () => {
      active = false;
    };
  }, [isTraveler, targetType, targetId]);

  const handleToggle = async () => {
    if (!isAuthenticated) {
      toast({
        variant: 'info',
        title: 'Sign in required',
        description: 'Sign in as a traveler to save items to your favourites.',
      });
      return;
    }
    if (!isTraveler) {
      toast({
        variant: 'info',
        title: 'Traveler account required',
        description: 'Only registered travelers can save favourites.',
      });
      return;
    }

    setBusy(true);
    try {
      if (saved) {
        await favouritesApi.remove(targetType, targetId);
        setSaved(false);
        toast({
          variant: 'info',
          title: 'Removed from saved items',
          description: 'This item has been removed from your favourites.',
        });
      } else {
        await favouritesApi.add(targetType, targetId);
        setSaved(true);
        toast({
          variant: 'success',
          title: 'Saved to favourites',
          description: 'Find all your saved hotels, flights, trips, and stories under Saved.',
        });
      }
    } catch (err) {
      toast({
        variant: 'danger',
        title: 'Could not update saved items',
        description: getErrorMessage(err),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      variant={saved ? 'primary' : 'outline'}
      size={size}
      isLoading={busy}
      disabled={isLoading}
      aria-pressed={saved}
      onClick={() => void handleToggle()}
    >
      <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
      <span>{saved ? 'Saved' : label}</span>
    </Button>
  );
}
