# Garments reader interaction contract

The existing corner-peel page-turn prompt is an approved part of the reader. Preserve it alongside the actual page turn when changing performance, buffering or touch handling.

- On opening an edition, show the existing gentle lower-corner demonstration once the cover, paper reverse and decoded neighbouring preview are available. Keep its two small lifts and rests, timing, appearance and dismissal on real interaction. Do not replay it on every page.
- The prompt may use an already decoded neighbour preview. An actual turn still prepares and uploads every required full-resolution artwork/reverse before the gesture commits. Keep the current page visible while required artwork loads.
- Slow speculative loading must leave the prompt eligible. Completion of the artwork buffer or paper reverse re-arms the pending cue. Keep timers bounded and clean them on close, blur, gesture cancellation, resize and disposal.
- Preserve the broad fold geometry, soft initial pickup, closer engaged finger tracking, faster velocity-sensitive release, progressive reversal, one-page ordering and memory budgets. Keep native page zoom and readable accessible HTML when optional3D is unavailable.

## Regression caught on29 November2026

The memory fix correctly changed adjacent pages to smaller decoded previews, but the cue still required `PageTextures.ready()` (full resolution) for every adjacent face. It could exhaust retries and disappear. The corrected cue checks decoded availability and pre-uploads those existing textures without upgrading all neighbours. An exhausted early poll no longer discards eligibility; buffer and paper completion resume the cue.

The runtime regression suite covers full-detail neighbours, preview-only neighbours and neighbours arriving after4.5seconds, with onboarding enabled/disabled. Preview-only tests require that the prompt appears while the neighbour remains a preview. Existing tests retain interruption/cleanup, repeat opening, page transactions, cold-actual-turn readiness, quick forward/back flicks and memory protections. The new preview case was run against the previous runtime and failed, then passed with the fix.

Physical iPhone/Safari acceptance is still required. A cloud browser without WebGL can validate the HTML fallback, but it cannot validate the actual peel animation's appearance or timing.
