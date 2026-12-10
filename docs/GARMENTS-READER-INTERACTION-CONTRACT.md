# Garments reader interaction contract

The existing corner-peel page-turn prompt is an approved part of the reader. Preserve it alongside the actual page turn when changing performance, buffering or touch handling.

- On opening an edition, show the existing gentle lower-corner demonstration once the cover, paper reverse and decoded neighbouring preview are available. Keep its two soft lifts and rests, timing and dismissal on real interaction. The lower corner rolls inward over the face far enough to show the paper reverse, with twice the original reach and a fixed spine. Do not replay it on every page.
- The prompt may use an already decoded neighbour preview. An actual turn still prepares and uploads every required full-resolution artwork/reverse before the gesture commits. Keep the current page visible while required artwork loads.
- While the prompt lifts the cover, the next editorial page is underneath, with the usual paper on the back of the lifted cover. Buffer refreshes must preserve that pair until the cue ends; never show two copies of the cover.
- Slow speculative loading must leave the prompt eligible. Completion of the artwork buffer or paper reverse re-arms the pending cue. Keep timers bounded and clean them on close, blur, gesture cancellation, resize and disposal.
- Preserve the broad fold geometry, soft initial pickup, closer engaged finger tracking, faster velocity-sensitive release, progressive reversal, one-page ordering and memory budgets. Keep native page zoom and readable accessible HTML when optional3D is unavailable.

## Held pinch to inspect artwork

- A two-finger spread in the open 3D reader temporarily magnifies the same artwork. It follows the pinch midpoint within the artwork boundaries and caps at 2.75×. One-finger page-turn motion is unchanged.
- Lifting or cancelling either pinch finger returns to the full page over 180 ms. Other fingers from the same touch sequence cannot resume a curl, tap a page, or queue a turn. A new one-finger swipe can start immediately once the old fingers are up, without waiting for the animation.
- Only the current page can request finer artwork during the hold; keep the existing 2048px touch texture ceiling and the established page/drawing-buffer budgets. The optional 3D reader does not change browser zoom on other pages or the accessible HTML fallback.
- On an iPhone, verify that an off-center pinch shows the small print, both fingers can reposition it while held, the view returns when the first finger lifts, and the surviving finger cannot turn the page. Then try a fresh swipe in each direction.

## Editorial continuity for every edition

- Review the reverse after opening, both faces of the desktop spread, and the closing in single-page and accessible reading. Keep every supplied photograph, its order and its printed numbering unchanged.
- Use the approved matte beige stock and brown embossed GARMENTS wordmark. The closing uses the matching sign-off and G monogram. Use lines from that edition’s own artwork or approved copy. A future edition without custom art gets the branded house treatment, never bare beige paper or recycled copy from another edition.
- Preserve explicitly authored art or black stock and the physical page count. Draft preview uses the same paper that the published reader will show. Confirm the piece’s price with AC or Joy before publication; paper styling does not change price, stock or checkout.

## Desktop navigation

- Fine-pointer readers at 900px and wider have quiet gold previous and next buttons in separate black gutters. They run the reader’s existing page commands in both directions. Only hover or keyboard focus reveals “Click an arrow or drag a page.”
- A mouse can also click either black margin or the corresponding outer trim to turn a page. A brief hover hint and the matching gold arrow show the direction. The centre and binding are not mouse page-turn targets, and a mouse press in the margin cannot start an artwork drag.
- Keep the artwork clear of the controls and keep the page layout mode unchanged. The arrows do not take over touch, on-artwork drags, zoom, the opening corner cue or the accessible reading fallback. They hide while a reader notice is open.

## Regression caught on29 November2026

The memory fix correctly changed adjacent pages to smaller decoded previews, but the cue still required `PageTextures.ready()` (full resolution) for every adjacent face. It could exhaust retries and disappear. The corrected cue checks decoded availability and pre-uploads those existing textures without upgrading all neighbours. An exhausted early poll no longer discards eligibility; buffer and paper completion resume the cue.

The runtime regression suite covers full-detail neighbours, preview-only neighbours and neighbours arriving after4.5seconds, with onboarding enabled/disabled. Preview-only tests require that the prompt appears while the neighbour remains a preview. Existing tests retain interruption/cleanup, repeat opening, page transactions, cold-actual-turn readiness, quick forward/back flicks and memory protections. The new preview case was run against the previous runtime and failed, then passed with the fix.

Physical iPhone/Safari acceptance is still required. A cloud browser without WebGL can validate the HTML fallback, but it cannot validate the actual peel animation's appearance or timing.
