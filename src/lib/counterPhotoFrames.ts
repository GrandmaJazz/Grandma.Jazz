import type { CSSProperties } from 'react';
import responsiveImages from '@/lib/responsive-images.json';

// The Counter's display frame is almost square. The extra width keeps the
// complete hat brim while removing the original photograph's baked matte.
// These are display windows only: no new photo files or source edits.
const STAGE_RATIO = 24 / 23;
type Rect = readonly [x: number, y: number, width: number, height: number];
type Review =
  | { mode: 'cover'; position?: string }
  | { mode: 'crop' | 'contained'; rect: Rect; source: readonly [number, number] };

// Keys are the exact responsive-manifest base identities; a replaced or newly
// uploaded image is not treated as if it were the old one. The safe default
// shows its whole photograph until its composition has been reviewed.
const reviewed: Record<string, Review> = {
  // Bamboo j holder — first photo
  '5462c1d2faf690f7': {"mode": "cover", "position": "center"},
  // Bamboo j holder — alternate
  'fc748645dd124760': {"mode": "crop", "rect": [184, 0, 831.65217, 797], "source": [1200, 797]},
  // Classic snake board game — first photo
  '4fc487fed17a09cd': {"mode": "crop", "rect": [25, 67, 1112.34783, 1066], "source": [1200, 1200]},
  // Classic snake board game — alternate
  '96154f265598c867': {"mode": "crop", "rect": [130, 151, 937.04348, 898], "source": [1200, 1200]},
  // Smoking Hat — first photo
  '9c46a0e9c8f02d42': {"mode": "crop", "rect": [137, 151, 937.04348, 898], "source": [1200, 1200]},
  // Smoking Hat — alternate
  '34ea7294c7b1875e': {"mode": "crop", "rect": [118, 151, 937.04348, 898], "source": [1200, 1200]},
  // Rolling tray — first photo
  'c2c29a1f7e2de5b5': {"mode": "crop", "rect": [130, 151, 937.04348, 898], "source": [1200, 1200]},
  // Rolling tray — alternate
  '63d05c645e2cf04d': {"mode": "crop", "rect": [130, 0, 939.13043, 900], "source": [1200, 900]},
  // Hand fan — first photo
  'e40ba16cd315bc3a': {"mode": "cover", "position": "center"},
  // Hand fan — alternate
  'e0ad61d92d9d844e': {"mode": "crop", "rect": [248, 0, 704.34783, 675], "source": [1200, 675]},
  // Cork Coaster — first photo
  '0d2445f8e0b20905': {"mode": "crop", "rect": [151, 170, 898, 860.58333], "source": [1200, 1200]},
  // Cork Coaster — alternate
  'eef6a4a18a014964': {"mode": "crop", "rect": [260.86, 0, 939.13043, 900], "source": [1200, 900]},
  // Coffee bottle — first photo
  '2fab0aa40f25eba0': {"mode": "cover", "position": "center"},
  // Coffee bottle — alternate
  '3cc9716ecf5b04f0': {"mode": "crop", "rect": [0, 450, 1200, 1150.0], "source": [1200, 1600]},
  // Classic Grinder — first photo
  '86be24eac1b99645': {"mode": "crop", "rect": [31, 54, 1138, 1090.58333], "source": [1200, 1200]},
  // Classic Grinder — alternate
  '4574fc0101e543f9': {"mode": "crop", "rect": [130, 0, 939.13043, 900], "source": [1200, 900]},
  // Small grinder — first photo
  'e2a2ea8a5756d062': {"mode": "crop", "rect": [17, 42, 1165, 1116.45833], "source": [1200, 1200]},
  // Small grinder — alternate
  '185f6002d203b4d2': {"mode": "crop", "rect": [130, 0, 939.13043, 900], "source": [1200, 900]},
  // Smoking bag — first photo
  '0864cb437eeb21d9': {"mode": "cover", "position": "center"},
  // Smoking bag — alternate
  'ddd1a124695844a9': {"mode": "cover", "position": "center"},
  // T-shirt — first photo
  'fffc29745fe373d4': {"mode": "cover", "position": "center"},
  // T-shirt — alternate
  '3948da5e57e69f50': {"mode": "contained", "rect": [203, 280, 794, 920], "source": [1200, 1200]},
  // Matches — first photo
  'f7988a3f52fca3cc': {"mode": "cover", "position": "center"},
  // Matches — alternate
  '0cca80ae9932d801': {"mode": "crop", "rect": [151, 170, 898, 860.58333], "source": [1200, 1200]},
  // Umbrella — first photo
  '7a9b662d38690be6': {"mode": "cover", "position": "center"},
  // Umbrella — alternate
  '2dcf208c12773954': {"mode": "crop", "rect": [0, 262, 1080, 1035.0], "source": [1080, 1440]},
  // Chiang Mai Coffee Beans, Phuket-Roasted, 250 g — first photo
  'f76adfc61cb65677': {"mode": "cover", "position": "center"},
  // Storage jar — Small — first photo
  'cac9cc875db75c48': {"mode": "cover", "position": "center"},
  // All three storage jars — shared comparison photograph
  '712537444de0430d': {"mode": "contained", "rect": [51, 326, 1098, 548], "source": [1200, 1200]},
  // Zippo — first photo
  '179d5bb681c3cbcb': {"mode": "cover", "position": "center top"},
  // Zippo — alternate
  '9948b4f0476132ee': {"mode": "contained", "rect": [10, 268, 1180, 664], "source": [1200, 1200]},
  // Rolling kit — first photo
  'a4d2710e10ae71b0': {"mode": "cover", "position": "center"},
  // Rolling kit — alternate
  'a042fffa6abd6392': {"mode": "crop", "rect": [151, 170, 898, 860.58333], "source": [1200, 1200]},
  // Water flask — Black — first photo
  '42c4652ce73d5661': {"mode": "cover", "position": "center"},
  // Water flask — Black — alternate
  '957336ea8cea0e27': {"mode": "crop", "rect": [151, 339, 898, 860.58333], "source": [1200, 1200]},
  // Water flask — White — first photo
  'f30b5cc790780d5e': {"mode": "cover", "position": "center"},
  // Water flask — White — alternate
  'beaa82c3d12c2181': {"mode": "contained", "rect": [391, 50, 417, 1100], "source": [1200, 1200]},
  // Storage jar — Medium — first photo
  '8f39a706c9ef7e94': {"mode": "cover", "position": "center"},
  // Storage jar — Large — first photo
  '76c456a697a15245': {"mode": "cover", "position": "center"},
};

const pct = (value: number) => `${value * 100}%`;
const fullWindow: CSSProperties = { inset: 0 };

export function counterPhotoFrame(source: string): {
  mode: 'cover' | 'crop' | 'contained' | 'unreviewed';
  window: CSSProperties;
  image: CSSProperties;
  widthScale: number;
} {
  const entry = (responsiveImages as Record<string, { base: string }>)[source];
  const frame = entry && reviewed[entry.base.split('/').at(-1) || ''];
  if (!frame) return { mode: 'unreviewed', widthScale: 1, window: fullWindow, image: { objectFit: 'contain', objectPosition: 'center' } };
  if (frame.mode === 'cover') return {
    mode: frame.mode, widthScale: 1, window: fullWindow,
    image: { objectFit: 'cover', objectPosition: frame.position || 'center' },
  };

  const [x, y, w, h] = frame.rect;
  const [sourceW, sourceH] = frame.source;
  const aspect = w / h;
  // Contain the actual, unpadded photograph on the same matte as the card.
  // Wider group photos and tall portraits cannot safely fill a near-square
  // window without losing products, lettering or the flask's cap and base.
  const windowW = frame.mode === 'contained' ? Math.min(1, aspect / STAGE_RATIO) : 1;
  const windowH = frame.mode === 'contained' ? Math.min(1, STAGE_RATIO / aspect) : 1;
  return {
    mode: frame.mode,
    widthScale: Math.max(1, sourceW / w * windowW),
    window: {
      width: pct(windowW), height: pct(windowH),
      left: pct((1 - windowW) / 2), top: pct((1 - windowH) / 2),
    },
    image: {
      width: pct(sourceW / w), height: pct(sourceH / h),
      left: pct(-x / w), top: pct(-y / h), right: 'auto', bottom: 'auto',
      maxWidth: 'none', maxHeight: 'none',
      // The measured visible rectangle matches its own aspect ratio, hence
      // the decoded source retains its natural proportions.
      objectFit: 'fill',
    },
  };
}
