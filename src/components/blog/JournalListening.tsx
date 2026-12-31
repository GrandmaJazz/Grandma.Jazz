"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useMusicPlayer } from "@/contexts/MusicPlayerContext";
import { getAlbumTitle } from "@/lib/albumArtwork";

const RecordPicker = dynamic(() => import("@/components/CDCardCarousel"), {
  ssr: false,
  loading: () => <p className="gj-listening-loading" role="status">Finding your records…</p>,
});

/** A soundtrack is part of the welcome, not a requirement to read.
 *  The same player persists across articles; only an explicit click starts music. */
export default function JournalListening() {
  const { currentCard, isPlaying, playCard, play } = useMusicPlayer();
  const [selecting, setSelecting] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  const choose = () => {
    setSelecting(true);
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  };
  const close = () => {
    dialog.current?.close();
    setSelecting(false);
    trigger.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!selecting) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [selecting]);

  const album = currentCard ? getAlbumTitle(currentCard.imagePath, currentCard.title) : null;
  return (
    <section className="gj-journal-listening" aria-label="Music while you read">
      <svg className="gj-journal-record" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="21" stroke="currentColor" strokeWidth="1.4"/>
        <circle cx="24" cy="24" r="16" stroke="currentColor" strokeOpacity=".5"/>
        <circle cx="24" cy="24" r="11" stroke="currentColor" strokeOpacity=".38"/>
        <circle cx="24" cy="24" r="6" stroke="currentColor"/>
        <circle cx="24" cy="24" r="1.1" fill="currentColor"/>
      </svg>
      <div className="gj-listening-copy">
        <p className="gj-listening-title">{isPlaying && album ? "a little music as you read." : "set the mood, dear."}</p>
        <p>{isPlaying && album ? `Now playing: ${album}` : "Choose a record to keep you company."}</p>
      </div>
      <div className="gj-listening-actions">
        <button type="button" ref={trigger} className="gj-cta gj-cta--quiet" onClick={choose}>
          {currentCard ? "choose another record" : "choose a record"} <span aria-hidden="true">→</span>
        </button>
        {currentCard && !isPlaying && (
          <button type="button" className="gj-listening-resume" onClick={play}>Resume music</button>
        )}
      </div>
      <dialog
        ref={dialog}
        className="gj-listening-dialog"
        aria-labelledby="gj-listening-dialog-label"
        aria-modal={selecting || undefined}
        onClose={() => { setSelecting(false); trigger.current?.focus({ preventScroll: true }); }}
        onClick={e => { if (e.target === e.currentTarget) close(); }}
      >
        <h2 id="gj-listening-dialog-label" className="sr-only">Choose a record while you read</h2>
        <div className="gj-listening-dialog-inner">
          {selecting && <RecordPicker onCardClick={card => { playCard(card); close(); }} onUnavailable={close} />}
          <button type="button" className="gj-listening-dismiss" onClick={close}>continue reading quietly</button>
        </div>
      </dialog>
    </section>
  );
}
