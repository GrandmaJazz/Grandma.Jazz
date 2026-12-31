'use client';

import type { ImageProps } from 'next/image';
import Image from '@/components/ResponsiveImage';
import { counterPhotoFrame } from '@/lib/counterPhotoFrames';

// Crossfade whole individually framed photo layers, including their matte.
// The responsive source, alt, image loading and error behavior are unchanged.
export function CounterProductPhoto({ src, className, style, ...props }: ImageProps) {
  const source = typeof src === 'string' ? src : 'default' in src ? src.default.src : src.src;
  const frame = counterPhotoFrame(source);
  const scale = frame.widthScale;
  const sizes = `(max-width: 1023px) ${Math.ceil(50 * scale)}vw, (max-width: 1279px) ${Math.ceil(33 * scale)}vw, ${Math.ceil(320 * scale)}px`;
  return (
    <div className={`gj-counter-photo-layer ${className || ''}`} data-photo-frame={frame.mode}>
      <div className="gj-counter-photo-window" style={frame.window}>
        <Image {...props} src={src} sizes={sizes} style={{ ...frame.image, ...style }} />
      </div>
    </div>
  );
}
