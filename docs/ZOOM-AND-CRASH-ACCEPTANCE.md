# Zoom and crash acceptance — 28 November 2026

Scope: the entire public Grandma Jazz website. Source preparation is not device acceptance. No release, paid service, payment activation or customer-data changes are authorized by this checklist. Continue the existing consolidated release after the Vercel cooldown.

## Findings and source changes

| Surface | Inspection / change | Evidence and remaining work |
| --- | --- | --- |
| Garments reader | Previously preloaded up to six adjacent pages at full 2048px and could request 4096px zoom artwork. Keep adjacent pages at 1024px previews; only visible/turn-required pages receive full detail. Serialize image decode; clear owned canvas backing stores when disposed; leave shared shelf canvases intact. Cap touch-device zoom artwork at 2048px, desktop at 3072px, native detail and GPU maximum. | Cache/reader tests exercise real allocation dimensions, disposal, late requests, failed artwork and deferred page readiness. This is a plausible memory-risk reduction; Joy's crash cause remains unconfirmed without device reproduction. |
| Garments drawing buffer | Touch devices capped at DPR2 and 3 million drawing-buffer pixels; desktop DPR3 and 6 million pixels. Resize preserves budget. | Helper tests cover phone/tablet/desktop/large desktop. Native browser pinch and reader pinch remain different paths, both need device acceptance. |
| Garments turn | Existing transaction waits for required artwork and beige reverse and uploads textures before the curl. Keep source page visible during delayed loads. No new spinner or post-turn artwork reveal. | Deferred-page regression checks source frame while waiting and destination frame after settlement. Failed required image keeps logical source position and offers retry. |
| Events / platform HTML | Removed maximum-scale=1 from shared platform viewport, allowing native zoom. Garments immersive viewport already restores prior metadata on exit. | Platform production build and device acceptance required for embedded and directly opened pages. |
| Family Wall | Preserve virtualized brick window. Keep embedded wall layout stable while the outer visual viewport is pinched, so zoom does not repeatedly recycle/reflow the wall. Allow native pinch via CSS. Cancel row drag on multi-touch / native zoom without flinging or preventing the pinch. Ctrl-wheel pinch bypasses row wheel handling. | Event harness checks pinch cancellation, single-finger movement, independent row ownership, momentum and cleanup. Real touch gesture recognizers cannot be validated by that harness. |
| Homepage / record player | Existing intro completion unmount, pixel-budgeted record rendering, lazy visibility and stall recovery retained. Existing lost/restored context listeners and resource disposal inspected. | ThreeViewer still allocates a WebGL context while mounted; on context loss homepage fallback must remain navigable. Test runtime failure / background / return. No new render-quality claim. |
| Music controls | Global playback clock isolation from c0dd1a2 retained. Drag handles intentionally own their gesture; normal page surfaces permit browser zoom. | Verify all nine albums/ten tracks and audio continuation while zooming, navigation and backgrounding; no audio replacements. |
| Journal | Existing reader suspends auto-scroll while native viewport scale exceeds 1.01; native page scrolling retained. | Verify index/article at 200% and 400%, selection, internal links, reduced motion and back navigation. |
| Shop / product / cart / checkout | Existing card/detail image sizes and failure states inspected. Native images use original sources while optimizer allowance is unavailable. Image decode surfaces can remain large even with sizes attributes when optimization is disabled. | Audit actual source dimensions/decoded memory on devices. Verify gallery switching and cart at 200%/400%; payment must remain blocked under existing commercial restrictions. Do not introduce duplicate inventories. |
| Video | Existing SessionVideo pauses on native zoom/background and removes offscreen mobile sources while preserving poster/layout. | Verify zoom/unzoom does not restart hidden playback or leave decoder surfaces growing. Source removal alone is not evidence of decoder-memory release on WebKit. |
| Other canvas surfaces | Ticket PNG export explicitly uses scale2; check-in camera canvases follow captured video size. BambooScrollShowcase has no current imports, so it is not a live homepage context. | Test isolated ticket fixture only; do not alter private events. Check camera shutdown after navigating away when authorized test host access is available. |

## Repeatable physical/browser pass

Run on Joy's exact phone/browser first, then a second iPhone Safari and Android Chrome. Desktop Safari/WebKit and Chromium supplement, but do not replace, physical iPhone acceptance. Record model, OS, browser/version, power mode, viewport, exact source commit and embedded bundle, network and every observed reload/crash. Use isolated Family/order/event fixtures only. No fake production members or real customer emails.

| Page or pathway | Required checks |
| --- | --- |
| Home / Visit / About | Scroll entire long page, pinch 1x→2x→4x→1x on images and text, rotate, open/close menu and floating player, verify no missing sections, black page, horizontal trap or reload. |
| Garments shelf / every edition / HTML fallback | Repeated reader pinch and native zoom, pan, rapid reverse direction, slow broad edge peel, all edition seams, close/reopen, sold notice and accessible content. Delay and fail destination requests: current artwork stays until a ready turn; no blank/loading page after curl. Repeat 20 editions/turn cycles and compare retained textures after returning to shelf. |
| Family / join / personal brick | Zoom wall and form, keyboard open/close, drag and pinch cancellation, saved brick, return without intro replay, five-second rotation and 4.20-second central-row hold. Use isolated identity and never send customer mail. |
| Journal listing / article | Zoom text/photographs while auto-scroll runs; selection pauses, links work, page resumes smoothly only after zoom returns. |
| Shop listing / product / cart / checkout | Pinch image, swap variants/gallery, open cart/menu, inspect total and form errors under zoom, browser back/forward. No payment until inventory/shipping/commercial gates approved. |
| Events announcement / archive / reservation fixture | Zoom information/calendar/share/terms and form; recover after keyboard/background; native public booking remains disabled. No bank details or new payment instructions. |
| Music across all routes | Switch all nine albums, play ten approved tracks, zoom, background/return and navigate back/forward without lost or duplicate audio; native media controls and volume remain usable. |

Each pathway also needs: slow network, one interrupted image, one blocked optional WebGL/video asset, tab hidden for 60 seconds, navigation away/back and BFCache return; no missing core HTML or endless animation loop. Test layouts at 320,390,1050,1440 CSS pixels. At 200%/400% zoom, interactive controls and text must remain reachable; deliberate horizontal shelves and reader panning are distinct from accidental body overflow.

## Release gates

- Preserve scheduled 29 November 19:38:53 Phuket release, reconcile remote main first. Do not deploy during cooldown or retry repeatedly.
- Keep the stability candidate separate from commerce and new matte/emboss treatments. Added effects must not compromise stability; validate their construction cost before including.
- Run root regression tests, platform reader/cache/validation tests, both TypeScript checks, Next production build, platform/Family/server builds.
- Use one consolidated preview when permitted. Record production commit AND public platform bundle after release; Vercel frontend alone does not publish the Garments platform bundle.
- Physical iPhone pass, actual decoded-memory/texture observations, crash-free repeated interactions, and real-user acceptance remain outstanding. A successful mocked renderer test is not an iOS GPU-memory measurement or proof of crash prevention.

## Local verification recorded

- Root suite: 147 tests passed, including native-pinch cancellation and unchanged Family momentum/cleanup cases.
- Focused reader/cache/memory suite: 27 passed. Final deferred-turn frame assertions were then added and reader runtime suite rerun: 11 passed.
- Root and platform TypeScript checks passed independently. Next build's configured lint/type skips are not counted as type checks.
- Next production build passed with the existing Render API origin; separate Family build/release-asset check and complete platform client/Family/server build passed.
- Existing Vite chunk-size warning remains; not treated as a verified mobile performance improvement.
- No real browser/device execution or live deployment of these changes has occurred. Actual WebKit process memory, visual acceptance and crash reproduction remain outstanding.
