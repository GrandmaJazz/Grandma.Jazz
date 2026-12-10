import { describe, expect, it } from "vitest";
import { boundedPan, fitReader, gestureDirection, phoneGestureDirection, latestFrameValue, readerTiming, releaseDuration, mobilePeelStep, mobilePeelTarget, mobileReleasePhase, mobileBackPeelOpacity, tapZone, heldPinchLayout, READER_PINCH_LIMIT, DESKTOP_PAGE_TURN_GUTTER, desktopPageTurnInset, mousePageTurnTarget } from "../client/src/garments/readerLayout";
import { shelfAutoStep, shelfDriftDirection, shelfSpacing, archiveTurn, releaseProgress, shelfRails, shelfReadingOrder, shelfLimit, shelfCoast, shelfLoopOffset, shelfLoopCoast, shelfLoopSlot, shelfEdgeOpacity } from "../client/src/garments/navigation";
import { cabinetLayout } from "../client/src/garments/cabinet";
import * as THREE from "three";
import { fitReaderShadow } from "../client/src/garments/readerShadow";

describe("continuous page transactions and shelf rails", () => {
  it("reads only the selected shelf row in its existing left-to-right order", () => {
    const issues = Array.from({ length: 12 }, (_, index) => ({ slug: `issue-${index + 1}` }));
    for (const selected of [0, 4, 10]) expect(shelfReadingOrder(issues, issues[selected].slug).map(issue => issue.slug)).toEqual(["issue-1", "issue-3", "issue-5", "issue-7", "issue-9", "issue-11"]);
    for (const selected of [1, 5, 11]) expect(shelfReadingOrder(issues, issues[selected].slug).map(issue => issue.slug)).toEqual(["issue-2", "issue-4", "issue-6", "issue-8", "issue-10", "issue-12"]);
    expect(shelfReadingOrder(issues.slice(0, 7), "issue-6").map(issue => issue.slug)).toEqual(["issue-2", "issue-4", "issue-6"]);
    expect(shelfReadingOrder(issues.slice(0, 1), "issue-1")).toEqual([issues[0]]);
    expect(shelfReadingOrder(issues, "missing")).toEqual([]);
    expect(issues.map(issue => issue.slug)).toEqual(Array.from({ length: 12 }, (_, index) => `issue-${index + 1}`));
  });
  it("keeps the high-resolution page shadow tightly framed and stable during translation", () => {
    const light = new THREE.DirectionalLight(), group = new THREE.Group();
    group.position.set(-.5, 1.6, 1.6);
    fitReaderShadow(light, group, 1, 4 / 3);
    const camera = light.shadow.camera;
    const size = [camera.right - camera.left, camera.top - camera.bottom];
    expect(Math.max(...size)).toBeLessThan(3.2);
    // Under one CSS pixel per shadow texel even at a full-height desktop page.
    expect(Math.max(...size) / 2048 * 660).toBeLessThan(1.1);
    group.position.x = .2;
    fitReaderShadow(light, group, 1, 4 / 3);
    expect(camera.right - camera.left).toBeCloseTo(size[0], 10);
    expect(camera.top - camera.bottom).toBeCloseTo(size[1], 10);
    expect(camera.near).toBeGreaterThan(0);
    expect(camera.far).toBeGreaterThan(camera.near);
  });
  it("prints each desktop closing on page three's reverse beside the next cover", () => {
    const closing = Array.from({ length: 12 }, (_, index) => index * 4 + 3);
    for (let issue = 0; issue < 12; issue++) {
      const cover = issue * 4;
      expect(archiveTurn(cover, 48, false, "forward", closing)).toMatchObject({ front: cover, reverse: -1, right: cover + 1, destination: cover + 1 });
      const lastTurn = archiveTurn(cover + 2, 48, false, "forward", closing)!;
      expect(lastTurn).toMatchObject({ front: cover + 2, reverse: cover + 3, destination: (cover + 4) % 48, right: (cover + 4) % 48 });
      expect(lastTurn.required).toContain(cover + 3);
      expect(archiveTurn(lastTurn.destination, 48, false, "backward", closing)).toMatchObject({ front: cover + 2, reverse: cover + 3, destination: cover + 2 });
      expect(archiveTurn(cover + 2, 48, true, "forward", closing)).toMatchObject({ destination: cover + 3, reverse: -1 });
    }
  });
  it("devotes more screen space to covers while retaining both complete shelves", () => {
    for (const [width, height] of [[320, 405], [390, 500], [1050, 650], [1440, 600]]) {
      const mobile = width < 640;
      const layout = cabinetLayout(12, mobile, width / height);
      const coverPixels = 1.35 * Math.min(height * .98 / layout.height, width * .96 / layout.width);
      const oldHeight = (2 * 1.78 + 1.62) * .84;
      const oldWidth = Math.max((mobile ? 2 : 5) * 1.24 + .14 + .98, oldHeight * width / height * .96 / .98);
      const oldCoverPixels = (4 / 3) * Math.min(height * .98 / oldHeight, width * .96 / oldWidth);
      expect(coverPixels / oldCoverPixels).toBeGreaterThan(mobile ? 1.14 : 1.10);
      expect(layout.rows).toBe(2);
      expect(layout.slotWidth).toBeGreaterThan(1.10);
      // The entire 4:3 cover sits below the cornice and above its shelf.
      expect((layout.rowY(0) - .735) * layout.verticalScale + 1.35).toBeLessThan((layout.opening / 2 - .01) * layout.verticalScale);
    }
  });
  it("leaves editions to discover on both desktop rows with twelve editions", () => {
    const rails = shelfRails(Array.from({ length: 12 }, (_, i) => i), false);
    expect(rails.columns).toBe(5);
    expect(rails.lanes.map(lane => lane.length)).toEqual([6, 6]);
    expect(shelfLimit(rails.lanes, rails.columns)).toBe(1);
    for (let row = 0; row < 2; row++) {
      for (let index = 0; index < 6; index++) expect(shelfLoopSlot(index, index, 6, rails.columns).opacity).toBe(1);
    }
    expect(cabinetLayout(12, false, 1440 / 600).columns).toBe(5);
    expect(shelfRails(Array.from({ length: 12 }), true).columns).toBe(2);
  });
  it("wraps either shelf continuously with no position or velocity jump", () => {
    expect(shelfLoopOffset(6.2, 6)).toBeCloseTo(.2);
    expect(shelfLoopOffset(-.2, 6)).toBeCloseTo(5.8);
    expect(shelfLoopOffset(100, 1)).toBe(0);
    for (const velocity of [-.02, .02]) {
      const a = shelfLoopCoast(5.9, velocity, 16, 6);
      const b = shelfLoopCoast(5.9, velocity, 17, 6);
      const distance = Math.min(Math.abs(b.offset - a.offset), 6 - Math.abs(b.offset - a.offset));
      expect(distance).toBeLessThan(.021);
      expect(a.done).toBe(false);
      expect(shelfLoopCoast(5.9, velocity, 2000, 6).done).toBe(true);
    }
    expect(shelfLoopSlot(0, 0, 1, 1)).toEqual({ centre: 0, opacity: 1 });
    expect(shelfLoopSlot(0, .5, 5, 6).opacity).toBe(1);
    for (const columns of [2, 6]) {
      const before = shelfLoopSlot(0, .5 - .0001, 6, columns);
      const after = shelfLoopSlot(0, .5 + .0001, 6, columns);
      expect(before.opacity).toBe(1);
      expect(after.opacity).toBe(1);
      expect(shelfLoopSlot(0, 0, 6, columns).opacity).toBe(1);
      // Every edition occupies the first opaque slot during one circuit.
      for (let index = 0; index < 6; index++) expect(shelfLoopSlot(index, index, 6, columns).opacity).toBe(1);
    }
  });
  it("visits every single-page face in both directions, including covers", () => {
    for (const count of [1, 7, 8, 17, 1000]) {
      for (let index = 0; index < count; index++) {
        const next = archiveTurn(index, count, true, "forward");
        const previous = archiveTurn(index, count, true, "backward");
        if (count === 1) { expect(next).toBeNull(); expect(previous).toBeNull(); continue; }
        expect(next).toMatchObject({ source: index, destination: (index + 1) % count, front: index, reverse: -1, right: (index + 1) % count });
        expect(previous).toMatchObject({ source: index, destination: (index + count - 1) % count, front: (index + count - 1) % count, reverse: -1, right: index });
      }
    }
  });
  it("uses identical artwork order on phones and desktop, with an independent paper reverse", () => {
    for (const single of [false, true]) for (let index = 0; index < 48; index++) {
      const next = archiveTurn(index, 48, single, "forward");
      const previous = archiveTurn(index, 48, single, "backward");
      expect(next).toMatchObject({ source: index, destination: (index + 1) % 48, front: index, reverse: -1, right: (index + 1) % 48 });
      expect(previous).toMatchObject({ source: index, destination: (index + 47) % 48, front: (index + 47) % 48, reverse: -1, right: index });
    }
  });
  it("keeps both desktop faces populated over repeated archive circuits", () => {
    const closing = [3, 7, 11];
    for (const direction of ["forward", "backward"] as const) {
      let index = 0;
      for (let step = 0; step < 36; step++) {
        const turn = archiveTurn(index, 12, false, direction, closing)!;
        expect(turn.right).toBeGreaterThanOrEqual(0);
        expect(turn.left).toBeGreaterThanOrEqual(0);
        expect(turn.required).toContain(turn.right);
        expect(turn.required).toContain(turn.front);
        const undo = archiveTurn(turn.destination, 12, false, direction === "forward" ? "backward" : "forward", closing)!;
        expect(undo.destination).toBe(index);
        index = turn.destination;
      }
      expect(index).toBe(0);
    }
    expect(archiveTurn(10, 12, false, "forward", closing)).toMatchObject({ front: 10, reverse: 11, right: 0, destination: 0 });
    expect(archiveTurn(0, 12, false, "backward", closing)).toMatchObject({ front: 10, reverse: 11, right: 0, destination: 10 });
    expect(archiveTurn(0, 0, true, "forward")).toBeNull();
  });
  it("leaves the cover opaque until its visible pixels reach the actual shelf edge", () => {
    for (const x of [-1, -.5, 0, .5, 1]) expect(shelfEdgeOpacity(x, 1.2, .05)).toBe(1);
    expect(shelfEdgeOpacity(1.175, 1.2, .05)).toBeCloseTo(.5);
    expect(shelfEdgeOpacity(1.2, 1.2, .05)).toBe(0);
    expect(shelfEdgeOpacity(-1.2, 1.2, .05)).toBe(0);
    // A partly clipped cover keeps its whole interior opaque.
    expect(shelfEdgeOpacity(-.9, 1.2, .05)).toBe(1);
    expect(shelfEdgeOpacity(-1.4, 1.2, .05)).toBe(0);
  });
  it("continues release velocity without overshooting the paper endpoints", () => {
    for (const to of [0, 1]) for (const velocity of [-.003, 0, .003]) {
      expect(releaseProgress(.4, to, velocity, 250, 0)).toBe(.4);
      expect(releaseProgress(.4, to, velocity, 250, 1)).toBeCloseTo(to);
      for (let i = 0; i <= 100; i++) expect(releaseProgress(.4, to, velocity, 250, i / 100)).toBeGreaterThanOrEqual(0);
    }
    expect((releaseProgress(.4, 1, .001, 250, .0001) - .4) / .0001 / 250).toBeCloseTo(.001, 5);
    expect((releaseProgress(.4, 1, -.001, 250, .0001) - .4) / .0001 / 250).toBeCloseTo(-.001, 5);
  });
  it("coasts through fractional positions, slows continuously, and stops at either row end", () => {
    const samples = [0, 16, 32, 48, 64].map(t => shelfCoast(.4, .003, t, 4).offset);
    expect(samples[0]).toBe(.4);
    expect(samples[1]).toBeGreaterThan(samples[0]);
    expect(samples[2] - samples[1]).toBeLessThan(samples[1] - samples[0]);
    expect(samples[3] % 1).not.toBe(0);
    expect(shelfCoast(.4, .003, 2000, 4).done).toBe(true);
    expect(shelfCoast(3.8, .02, 1000, 4)).toEqual({ offset: 4, done: true });
    expect(shelfCoast(.2, -.02, 1000, 4)).toEqual({ offset: 0, done: true });
    expect(shelfCoast(1.7, 0, 100, 4)).toEqual({ offset: 1.7, done: true });
  });
  it("keeps all editions reachable on bounded shelf rows", () => {
    for (const count of [1, 4, 6, 12, 23, 1000]) for (const mobile of [false, true]) {
      const items = Array.from({ length: count }, (_, i) => i);
      const rails = shelfRails(items, mobile);
      expect(rails.rows).toBe(2);
      expect(shelfLimit(rails.lanes, rails.columns)).toBe(Math.max(0, Math.ceil(count / 2) - rails.columns));
      expect(rails.lanes.flat().slice().sort((a, b) => a - b)).toEqual(items);
      expect(rails.lanes.flatMap(lane => lane.slice(0, rails.columns)).sort((a, b) => a - b)).toEqual(items.slice(0, rails.rows * rails.columns));
    }
  });
});

describe("immersive reader layout", () => {
  it("starts phone corners promptly without turning on a vertical centre scroll", () => {
    expect(phoneGestureDirection(-4, 16, true)).toBeNull();
    expect(phoneGestureDirection(4, 16, true)).toBeNull();
    expect(phoneGestureDirection(-10, 16, true)).toBe("forward");
    expect(phoneGestureDirection(10, 16, true)).toBe("backward");
    expect(phoneGestureDirection(-4, 0, false)).toBeNull();
    expect(phoneGestureDirection(-10, 80, false)).toBeNull();
    expect(phoneGestureDirection(-20, 8, false)).toBe("forward");
    expect(releaseDuration(0, true, 0, true, true)).toBe(480);
    expect(releaseDuration(.7, true, 1, false, true)).toBeLessThan(releaseDuration(.7, true, 0, false, true));
    expect(releaseDuration(.7, true, 1, false, true)).toBeGreaterThanOrEqual(220);
  });
  it("derives turn direction from live horizontal movement, not grab position", () => {
    expect(gestureDirection(-80, 2)).toBe("forward");
    expect(gestureDirection(80, 2)).toBe("backward");
    expect(gestureDirection(-30, 80)).toBeNull();
    expect(gestureDirection(-6, 0)).toBeNull();
    expect(gestureDirection(8, 0, 8)).toBeNull();
  });
  it.each([[320, 456], [390, 732], [844, 278], [768, 900], [1024, 656], [1440, 888]])("fits uncropped pages in %sx%s available space", (width, height) => {
    for (const aspect of [.5, .75, 1, 1.5]) {
      const fit = fitReader(width, height, aspect, 1);
      expect(fit.pagePixels * (fit.single ? 1 : 2)).toBeLessThanOrEqual(width - fit.inset * 2 + .001);
      expect(fit.heightPixels).toBeLessThanOrEqual(height - fit.inset * 2 + .001);
      expect(fit.pagePixels / fit.heightPixels).toBeCloseTo(aspect);
      if (!fit.single) expect(fit.pagePixels).toBeGreaterThanOrEqual(360);
    }
  });
  it("retains single pages in phone landscape and narrow tablet portrait", () => {
    expect(fitReader(844, 278, .75, 1).single).toBe(true);
    expect(fitReader(768, 900, .75, 1).single).toBe(true);
    expect(fitReader(1440, 888, .75, 1).single).toBe(false);
  });
  it("cannot pan a page outside its visible bounds", () => {
    expect(boundedPan(100, 1, 1.1, 1)).toBe(0);
    expect(boundedPan(100, 1, 1.1, 2)).toBeCloseTo(.45);
    expect(boundedPan(-100, 1, 1.1, 2)).toBeCloseTo(-.45);
  });
  it("reserves centre taps for controls and edges for page navigation", () => {
    expect(tapZone(.1)).toBe("previous"); expect(tapZone(.5)).toBe("centre"); expect(tapZone(.9)).toBe("next");
  });
});
describe("reader animation scheduling", () => {
  it("keeps only the latest pointer position for each frame", () => {
    const latest = latestFrameValue<number>();
    for (let i = 0; i < 100; i++) latest.set(i);
    expect(latest.take()).toBe(99); expect(latest.take()).toBeUndefined();
    latest.set(42); latest.clear(); expect(latest.take()).toBeUndefined();
  });
  it("uses a soft bounded landing while retaining velocity response", () => {
    expect(readerTiming.pickup).toBeGreaterThanOrEqual(250);
    expect(readerTiming.pickup).toBeLessThanOrEqual(450);
    expect(readerTiming.closing + readerTiming.returning).toBeLessThanOrEqual(700);
    for (const complete of [true, false]) for (const p of [0, .25, .5, .75, 1]) for (const v of [-3, 0, 3]) {
      const duration = releaseDuration(p, complete, v);
      expect(duration).toBeGreaterThanOrEqual(250); expect(duration).toBeLessThanOrEqual(460);
    }
    expect(releaseDuration(.2, true, 2)).toBeLessThan(releaseDuration(.2, true, 0));
    expect(releaseDuration(0, true, 0, true)).toBe(460);
  });
});

describe("gentle shelf discovery", () => {
  it("keeps the same elapsed-time speed at 30, 60 and 120 Hz without a resume jump", () => {
    const run = (fps: number) => {
      let velocity = 0, position = 0;
      for (let n = 0; n < fps * 10; n++) {
        const next = shelfAutoStep(velocity, 1 / fps);
        velocity = next.velocity; position += next.pixels;
      }
      return position;
    };
    expect(Math.abs(run(30) - run(120))).toBeLessThan(.3);
    expect(run(60)).toBeGreaterThan(165);
    expect(shelfAutoStep(18, 30, true)).toEqual({ velocity: 0, pixels: 0 });
    expect(shelfAutoStep(0, 30).pixels).toBeLessThan(.1);
  });
  it("tightens shelf gaps while keeping even landscape covers separate", () => {
    expect(shelfSpacing(1.8, [1.01, .9])).toBeCloseTo(1.512);
    expect(shelfSpacing(1.16, [1.1])).toBeCloseTo(1.18);
    expect(shelfSpacing(1.16, [1.01])).toBeCloseTo(1.09);
  });
});

import { test } from "vitest";
test("shelf automatic drift alternates direction without changing speed", () => {
  expect(shelfDriftDirection(0)).toBe(1);
  expect(shelfDriftDirection(1)).toBe(-1);
  expect(shelfDriftDirection(2)).toBe(1);
});

it.each(["forward","backward"] as const)("starts the %s lift softly without a clock dragging the page away from a held finger", direction => {
  const width = 360;
  const span = direction === "forward" ? width * 2 : width;
  expect(mobilePeelTarget(0, 0, width, direction, true).phase).toBe(0);
  const tiny = mobilePeelTarget(8, 0, width, direction, true).phase;
  expect(tiny * span).toBeGreaterThan(0);
  expect(tiny * span).toBeLessThan(4);
  expect(mobilePeelTarget(120, 0, width, direction, true).phase * span).toBeCloseTo(120);
  expect(mobilePeelTarget(120, 70, width, direction, true).phase * span).toBeCloseTo(120);
  const held = mobilePeelTarget(16, 0, width, direction, true).phase;
  let p = 0;
  for (let i=1; i<=12; i++) {
    const next = mobilePeelStep(p, held, 16, .0055, i*16);
    expect(next).toBeGreaterThanOrEqual(p);
    expect(next).toBeLessThanOrEqual(held + .000001);
    p = next;
  }
  expect(p).toBe(held);
  expect(mobilePeelStep(p, held, 1000)).toBe(p);
});

it.each([30,60,120])("tracks and reverses at %s Hz without chasing a stale absolute position", fps => {
  for (const direction of ["forward","backward"] as const) {
    const dt = 1000/fps, width = 360, span = direction === "forward" ? width * 2 : width;
    let p=0;
    for(let i=1;i<=fps*.6;i++){
      const age=i*dt, target=mobilePeelTarget(age/600*180,0,width,direction,true).phase;
      const next=mobilePeelStep(p,target,dt,.0055,age);
      expect(next).toBeGreaterThanOrEqual(p);
      expect(next).toBeLessThanOrEqual(target + .000001);
      expect(next-p).toBeLessThanOrEqual(.075001);
      p=next;
    }
    expect(Math.abs(180-p*span)).toBeLessThan(7);
    const reversed=mobilePeelTarget(125, 0, width, direction, true).phase;
    for(let i=1;i<=fps*.12;i++) {
      const next=mobilePeelStep(p,reversed,dt);
      expect(next).toBeLessThanOrEqual(p);
      expect(next).toBeGreaterThanOrEqual(reversed-.000001);
      p=next;
    }
    expect(Math.abs(125-p*span)).toBeLessThan(2);
  }
});

it("reveals the quiet reverse from the left without flashing a solid strip", () => {
  expect(mobileBackPeelOpacity(0)).toBe(0);
  expect(mobileBackPeelOpacity(.014)).toBeLessThan(.12);
  expect(mobileBackPeelOpacity(.035)).toBeGreaterThan(.4);
  expect(mobileBackPeelOpacity(.075)).toBe(1);
  expect(mobileBackPeelOpacity(.5)).toBe(1);
});

it("limits a burst from a dropped frame and carries a flick into the landing without reversing",()=>{
  expect(mobilePeelStep(0,.8,16,.0055,16)).toBeLessThan(.04);
  expect(mobilePeelStep(.8,0,1000)).toBeGreaterThanOrEqual(.725 - .000001);
  for (const to of [0,1]) {
    const from=.22, direction=to===1?1:-1;
    let before=from;
    for (let i=1;i<=30;i++) {
      const p=mobileReleasePhase(from,to,direction*.01,300,i/30);
      expect(direction*(p-before)).toBeGreaterThanOrEqual(-.000001);
      expect(direction*(to-p)).toBeGreaterThanOrEqual(-.000001);
      before=p;
    }
    expect(before).toBe(to);
  }
  expect(mobileReleasePhase(.2,1,.002,280,.04)).toBeGreaterThan(mobileReleasePhase(.2,1,0,280,.04));
});

it("completes fast mobile flicks sooner without permitting violent zero-length releases",()=>{
  for(const complete of [true,false]) for(const p of [0,.25,.5,.75,1]) {
    const slow=releaseDuration(p,complete,0,false,true);
    const fast=releaseDuration(p,complete,1.5,false,true);
    expect(fast).toBeLessThan(slow);expect(fast).toBeGreaterThanOrEqual(220);
    expect(slow).toBeLessThanOrEqual(560);
  }
});



describe("held reader zoom layout", () => {
  it("keeps the chosen artwork point under a moving two-finger midpoint", () => {
    const centre = { x: 195, y: 400 };
    const start = { x: 160, y: 360, distance: 60 };
    const pixel = .002;
    const anchorX = (start.x - centre.x) * pixel;
    const anchorY = (centre.y - start.y) * pixel;
    const view = heldPinchLayout({ x: 118, y: 381 }, { x: 238, y: 381 }, start, centre, pixel);
    expect(view.zoom).toBe(2);
    expect(centre.x + (anchorX * view.zoom + view.panX) / pixel).toBeCloseTo(178);
    expect(centre.y - (anchorY * view.zoom + view.panY) / pixel).toBeCloseTo(381);
  });

  it("caps zoom even for very close initial fingers and centers at fit", () => {
    const centre = { x: 195, y: 400 };
    const start = { x: 100, y: 100, distance: 2 };
    expect(heldPinchLayout({ x: 50, y: 100 }, { x: 340, y: 100 }, start, centre, .002).zoom).toBe(READER_PINCH_LIMIT);
    expect(heldPinchLayout({ x: 161, y: 125 }, { x: 162, y: 125 }, start, centre, .002)).toEqual({ zoom: 1, panX: 0, panY: 0 });
  });
});


it("reserves desktop arrow hit targets without changing the single/spread decision", () => {
  for (const [width, height] of [[900, 900], [1024, 768], [1440, 900], [1600, 860]]) {
    const standard = fitReader(width, height, .75, 1);
    const withArrows = fitReader(width, height, .75, 1, DESKTOP_PAGE_TURN_GUTTER);
    expect(withArrows.single).toBe(standard.single);
    expect(withArrows.heightPixels).toBeLessThanOrEqual(standard.heightPixels);
    const spreadWidth = withArrows.pagePixels * (withArrows.single ? 1 : 2);
    const gutter = (width - spreadWidth) / 2;
    expect(gutter).toBeGreaterThanOrEqual(DESKTOP_PAGE_TURN_GUTTER - .0001);
    expect(desktopPageTurnInset(width, spreadWidth) + 44).toBeLessThan(gutter);
    if ((width - standard.pagePixels * (standard.single ? 1 : 2)) / 2 >= DESKTOP_PAGE_TURN_GUTTER) {
      expect(withArrows.scale).toBe(standard.scale);
    }
  }
  expect(fitReader(390, 844, .75, 1).inlineInset).toBe(8);
});


it("turns by mouse on black margins and outer trim without taking over the artwork", () => {
  const spread = { left: -1, right: 1, bottom: -.7, top: .7 };
  const cover = { ...spread, left: 0 };
  for (const frame of [cover, spread]) {
    expect(mousePageTurnTarget(frame.left - .4, 0, frame, .04)).toEqual({ direction: "backward", area: "margin" });
    expect(mousePageTurnTarget(frame.right + .4, 0, frame, .04)).toEqual({ direction: "forward", area: "margin" });
    expect(mousePageTurnTarget(frame.left + .01, 0, frame, .04)).toEqual({ direction: "backward", area: "trim" });
    expect(mousePageTurnTarget(frame.right - .01, 0, frame, .04)).toEqual({ direction: "forward", area: "trim" });
    expect(mousePageTurnTarget(frame.left + .2, frame.top + .05, frame, .04)).toEqual({ direction: "backward", area: "margin" });
    expect(mousePageTurnTarget(frame.right - .2, frame.bottom - .05, frame, .04)).toEqual({ direction: "forward", area: "margin" });
    expect(mousePageTurnTarget((frame.left + frame.right) / 2, 0, frame, .04)).toBeNull();
  }
  expect(mousePageTurnTarget(0, 0, spread, .04)).toBeNull(); // no click-to-turn strip at the binding
});
