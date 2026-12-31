'use client';

import * as Dialog from '@radix-ui/react-dialog';
import dynamic from 'next/dynamic';
import { Music2, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useMusicPlayer } from '@/contexts/MusicPlayerContext';

const AlbumPicker = dynamic(() => import('@/components/CDCardCarousel'), {
  ssr: false,
  loading: () => <p className="py-10 text-center text-[#F5F1E6]/80" role="status">Finding the records…</p>,
});

// Music is an invitation, not an entry condition for shopping. Load the
// existing catalogue only after a deliberate choice; browsing is immediate.
export function CounterMusicInvitation() {
  const { currentCard, playCard } = useMusicPlayer();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button type="button" className="gj-counter-music">
          <Music2 size={15} aria-hidden="true" />
          {currentCard ? 'Change music' : 'Choose music'}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[110] bg-black/85 backdrop-blur-sm" />
        <Dialog.Content className="fixed inset-0 z-[111] overflow-y-auto overscroll-contain bg-[#0A0A0A] sm:inset-x-1/2 sm:inset-y-4 sm:w-[min(96vw,48rem)] sm:-translate-x-1/2 sm:rounded-box sm:border sm:border-[#B49B73]/40">
          <Dialog.Title className="sr-only">Choose music, if you like</Dialog.Title>
          <Dialog.Description className="sr-only">Pick one of Grandma Jazz's records or return to shopping without choosing music.</Dialog.Description>
          <Dialog.Close asChild>
            <button type="button" aria-label="Return to shopping" className="gj-cta gj-cta--quiet gj-cta--icon sticky top-3 ml-auto mr-4 flex z-30 bg-[#0A0A0A]">
              <X size={20} aria-hidden="true" />
            </button>
          </Dialog.Close>
          {open && <AlbumPicker onCardClick={card => { playCard(card); close(); }} onUnavailable={close} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
