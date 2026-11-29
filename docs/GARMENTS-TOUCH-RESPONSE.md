# Garments touch response — 29 November 2026

Owner feedback: the broad gradual peel now works without jumps, but engaged dragging and fast flicks feel delayed. Preserve that fold and readiness behavior; improve response after pickup and on release.

## Prepared change

- Retain a gentle, time-based edge pickup, reaching direct tracking after160ms instead of440ms. The first40ms remains below20% pickup. Do not restart the pickup when the finger reverses.
- Once engaged, use28ms tracking response instead of145ms; bound phase movement to0.085 per frame and ignore more than34ms of elapsed catch-up. Keep all pointer events coalesced onto the existing render frame.
- Mobile release responds to finger velocity, bounded220–560ms. Existing tap/queued single-page turns use480ms instead of850ms. Keep smooth landing, one-page ordering and cancellation.
- Preserve the broad fold geometry, touch thresholds, page order, texture/readiness gate and memory budgets. No speculative page is shown before its artwork/reverse are ready.

## Measured simulation (not device acceptance)

Same60Hz input trace: target progresses0→0.5 over600ms on a300px-wide page. Compare the exact main9176cc0 helper against the prepared helper, using each version's pickup ramp.

| Measure | Before | Prepared |
| --- | --- | --- |
| Modeled grabbed-edge lag at600ms |74.3px |10.2px |
| Release from phase0.3 at1.5px/ms |772ms |276ms |
| Release from phase0.3 with no velocity |772ms |486ms |

Four focused reader/layout/cache/memory files:61 tests passed with the existing repository test configuration (20-second per-test timeout, sequential files). Includes quick forward/backward flicks completing within352ms without skipping a page, cancellation, repeated archive circuits, pointer coalescing, cold-page readiness, previews and cleanup;30/60/120Hz tracking and reversal bounds. Independent strict TypeScript check of the reader dependency graph and browser-module bundle passed.

The reconstructed focused checkout is sufficient for these checks; the complete Next/platform/Family production build and real browser/physical iPhone acceptance have not been rerun for this candidate. No new preview/deployment or main ref update was performed. Use one consolidated approved release, verify its exact public embedded bundle, then test edge pickup, slow drag, faster flick, rapid reversal, immediate next flick, page seams and background/return on iPhone.

Main9176cc0 is confirmed READY on Vercel. The platform publisher for that commit built and the remote upload reported verification, but the overall Publish and verify job failed afterward; public HTML currently references index-Bg3KBZec.js. Do not treat that as a verified commit-to-bundle match until the built entry and public responses are compared. Do not bypass deployment restrictions or rerun publishing blindly.
