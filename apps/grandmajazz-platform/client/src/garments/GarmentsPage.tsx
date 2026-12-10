import { useShelfAutoScroll } from "./useShelfAutoScroll";
import { ReaderBackdrop } from "./ReaderBackdrop";
import type { ShelfBackdrop } from "./readerFlight";
import { withBrandPaper } from "./brandPaper";
import { editionSaleStatus } from "./editionSaleStatus";
import { GarmentsPickupDetails, garmentsPickup } from "../../../../../shared/site/GarmentsPickup";
import { ReaderPaperFace } from "./ReaderPaperFace";
import { lazy, Suspense, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, ChevronLeft, ChevronRight, BookOpen, RotateCcw, X } from "lucide-react";
import { shelfRails, shelfReadingOrder, shelfDriftDirection } from "./navigation";
import { FitSizingLabel, FitSizingNote } from "../../../../../shared/site/GarmentsFitSizingNote";
import { GARMENTS_INSTAGRAM_PROFILE, garmentsCurrencyLabel, garmentsEditionLabel, garmentsText } from "../../../../../shared/site/garmentsText";
import { garmentsNewsstandCopy } from "../../../../../shared/site/garmentsNewsstandCopy";
import { checkoutCurrencies } from "../../../../../shared/site/checkoutCurrencies";
import { useSiteLanguage } from "../../../../../shared/site/useSiteLanguage";
import { InstagramButtonLogo } from "../../../../../shared/site/InstagramButtonLogo";
import { useReaderChrome } from "./useReaderChrome";
import { buildMasterArchive, parseManifest, type GarmentsManifest, type GarmentsIssue } from "./issues";
import { PublicSiteHeader, PublicSiteFooter } from "@/components/PublicSiteChrome";
import type { SceneHandle } from "./GarmentsScene";
import type { ReaderStatus, ReaderHint } from "./runtime";
import "./garments.css";
import { loadGarmentsManifest, loadGarmentsScene } from "./loading";

const Scene = lazy(loadGarmentsScene);
const browsing: ReaderStatus = { mode: "browsing", slug: null, page: 0, count: 0, zoom: 1, error: null };
export default function GarmentsPage({ archive = false }: { archive?: boolean }) {
  const [location, navigate] = useLocation();
  const { language } = useSiteLanguage();
  const newsstand = garmentsNewsstandCopy(language);
  const base = archive ? "/garments/archive" : "/garments";
  const routeSlug = location.split("/")[archive ? 3 : 2];
  const [manifest, setManifest] = useState<GarmentsManifest | null>(null);
  const [issues, setIssues] = useState<GarmentsIssue[]>([]);
  const [loadError, setLoadError] = useState("");
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [headerReady, setHeaderReady] = useState(false);
  const [introReady, setIntroReady] = useState(false);
  const [entranceComplete, setEntranceComplete] = useState(false);
  const [status, setStatus] = useState<ReaderStatus>(browsing);
  const [readerArrived, setReaderArrived] = useState(false);
  const [backdrop, setBackdrop] = useState<ShelfBackdrop | null>(null);
  const [hint, setHint] = useState<ReaderHint | null>(null);
  const [fallback, setFallback] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [fallbackReason, setFallbackReason] = useState("");
  const editionsMenu = useRef<HTMLDetailsElement>(null);
  const scene = useRef<SceneHandle>(null);
  const lastSlug = useRef<string | null>(null);
  const loadTask = useRef(0);
  const locationRef = useRef(location); locationRef.current = location;
  const issue = issues.find(i => i.slug === status.slug || (fallback && i.slug === routeSlug));
  const root = useRef<HTMLDivElement>(null);
  const fallbackMotion = useRef(new WeakMap<HTMLElement, { position: number; direction: number }>());
  const immersive = !!issue && (fallback || readerArrived);
  const chrome = useReaderChrome(root, immersive, fallback || status.mode === "reading", status.mode === "returning");
  // The accessible, finite rails start at opposite ends before the first paint.
  // Never change a rail the visitor has already positioned.
  useLayoutEffect(() => {
    if (!fallback || immersive || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.current?.querySelectorAll<HTMLElement>('.garments-fallback-list').forEach((rail, row) => {
      if (fallbackMotion.current.has(rail)) return;
      const end = rail.scrollWidth - rail.clientWidth;
      if (end <= 0) return;
      const direction = shelfDriftDirection(row);
      if (direction < 0 && rail.scrollLeft === 0) rail.scrollLeft = end;
      fallbackMotion.current.set(rail, { position: rail.scrollLeft, direction });
    });
  }, [fallback, immersive, issues.length]);
  useShelfAutoScroll(root, !immersive && status.mode === "browsing", pixels => {
    if (!fallback) { scene.current?.driftRows(pixels); return; }
    root.current?.querySelectorAll<HTMLElement>('.garments-fallback-list').forEach((rail, row) => {
      const end = rail.scrollWidth - rail.clientWidth;
      if (end <= 0) return;
      let motion = fallbackMotion.current.get(rail);
      if (!motion) motion = { position: rail.scrollLeft, direction: shelfDriftDirection(row) };
      else if (Math.abs(rail.scrollLeft - motion.position) > .75) motion.position = rail.scrollLeft;
      motion.position = Math.max(0, Math.min(end, motion.position + pixels * motion.direction));
      if (motion.position >= end) motion.direction = -1;
      else if (motion.position <= 0) motion.direction = 1;
      rail.scrollLeft = motion.position;
      fallbackMotion.current.set(rail, motion);
    });
  });
  const busy = !["reading", "browsing", "error"].includes(status.mode);
  const load = async () => {
    const token = ++loadTask.current;
    setLoadError("");
    try {
      const response = await loadGarmentsManifest(archive);
      if (!response.ok) throw new Error("The archive could not be loaded.");
      const parsed = parseManifest(await response.json());
      const data = { ...parsed, issues: parsed.issues.map(withBrandPaper) };
      const records = [...data.issues].sort((a, b) => a.issueNumber.localeCompare(b.issueNumber, undefined, { numeric: true }) || a.publicationDate.localeCompare(b.publicationDate));
      if (import.meta.env.DEV && records.length === 0) {
        const { fixtureIssue } = await import("./fixtures");
        records.push(fixtureIssue);
      }
      if (routeSlug && !records.some(i => i.slug === routeSlug)) {
        const direct = await fetch(`/api/garments/issues/${encodeURIComponent(routeSlug)}`, { cache: "no-store" });
        if (direct.ok) records.push(...parseManifest(await direct.json()).issues.map(withBrandPaper));
      }
      if (token !== loadTask.current) return;
      setManifest(data); setIssues(records);
    } catch { if (token !== loadTask.current) return; setLoadError("The archive could not be loaded. Please try again."); }
  };
  useEffect(() => {
    document.title = "Garments | Grandma Jazz";
  }, []);
  useEffect(() => { document.body.classList.add("garments-active"); return () => { ++loadTask.current; document.body.classList.remove("garments-active"); }; }, []);
  useEffect(() => { setManifest(null); setIssues([]); setStatus(browsing); setReaderArrived(false); void load(); }, [archive]);
  useEffect(() => {
    if (!routeSlug && status.slug) scene.current?.command("close");
    if (routeSlug && !status.slug && status.mode === "browsing") scene.current?.select(routeSlug);
  }, [routeSlug]);
  useEffect(() => {
    if (status.mode !== "reading" || !status.slug) return;
    const chapterRoute = `${base}/${status.slug}`;
    if (locationRef.current !== chapterRoute) navigate(chapterRoute, { replace: true });
  }, [status.mode, status.slug, base]);
  useEffect(() => {
    if (immersive && chrome.keyboardEntry()) root.current?.querySelector<HTMLButtonElement>('[aria-label="Close magazine"]')?.focus({ preventScroll: true });
  }, [immersive]);
  useLayoutEffect(() => {
    if (hint) root.current?.querySelector(".garments-canvas-host")?.dispatchEvent(new Event("garments:hint-visible"));
  }, [hint]);
  const select = (slug: string) => {
    lastSlug.current = slug;
    if (fallback) navigate(`${base}/${slug}`);
    else scene.current?.select(slug);
  };
  const closeFallback = () => { navigate(base); setStatus(browsing); setReaderArrived(false); };
  const openAccessibleReader = () => {
    if (editionsMenu.current) editionsMenu.current.open = false;
    setFallback(true);
    requestAnimationFrame(() => {
      root.current?.querySelector<HTMLButtonElement>(".garments-fallback-shelves button")?.focus({ preventScroll: true });
    });
  };
  const control = (name: string, icon: React.ReactNode, action: () => void, disabled = false) => (
    <button type="button" className="gj-cta gj-cta--icon garments-control" aria-label={name} title={name} onClick={action} disabled={disabled}>{icon}</button>
  );
  return (
    <div ref={root} data-header-ready={headerReady} data-intro-ready={introReady} data-entrance-complete={entranceComplete} className={`garments-page garments-newsstand${logoLoaded ? " garments-logo-loaded" : ""}${immersive ? " garments-immersive" : ""}${chrome.visible ? "" : " garments-tools-hidden"}`} onAnimationEnd={event => { if (event.animationName === "garments-shelf-reveal" && (event.target as HTMLElement).matches(".garments-canvas-host, .garments-under-shelves")) setEntranceComplete(true); }} onFocusCapture={e => { if ((e.target as HTMLElement).closest(".garments-reader-tools, .garments-reader-top")) chrome.show(); }}>
      {immersive && <ReaderBackdrop snapshot={backdrop} returning={status.mode === "returning"} />}
      {immersive && issue && <div className="garments-reader-top">
        <PickupDisclosure edition={issue} key={issue.slug} showStaticStatus={!fallback} />
        <FitSizingDisclosure inReader />
        {control("Close magazine", <X />, () => fallback ? closeFallback() : scene.current?.command("close"), ["closing", "returning"].includes(status.mode))}
        <span className="garments-sr-only" aria-live="polite">Issue {issue.issueNumber}, {status.pageType === "cover" ? "cover" : `page ${status.page}`}</span>
      </div>}
      {immersive && issue && !fallback && <DesktopPageTurns disabled={status.mode !== "reading" || status.zoom > 1 || (status.globalCount ?? 1) < 2}
        onTurn={action => scene.current?.command(action)} />}
      <a href="#garments-main" className="garments-skip">Skip to archive</a>
      <PublicSiteHeader />
      <main id="garments-main" className="garments-main">
        <div className="garments-title-row">
          <div>
            <h1><img className="garments-section-logo" src={manifest?.logo || "/images/garments.png"} alt="Garments" onLoad={() => setLogoLoaded(true)} onError={() => setHeaderReady(true)} onAnimationEnd={event => { if (event.animationName === "garments-logo-reveal") setHeaderReady(true); }} /></h1>
          </div>
          <section className="garments-intro" aria-labelledby="garments-intro-hook" lang={language} onAnimationEnd={event => { if (event.animationName === "garments-intro-reveal") setIntroReady(true); }}>
            <h2 id="garments-intro-hook" className="gj-section-title garments-intro-hook">{newsstand.hookStart}<span className="gj-title-accent">{newsstand.hookAccent}</span></h2>
            <p className="gj-section-copy">{newsstand.description}</p>
          </section>
          {issue && <p className="garments-issue-title">{issue.title}{issue.publicationDate && <time dateTime={issue.publicationDate}>{issue.publicationDate}</time>}</p>}
        </div>

        {issues.some(i => i.isDevelopmentFixture) && <p className="garments-preview" role="note">Development preview · Test pages, not a published issue.</p>}
        {loadError ? <div className="garments-message" role="alert"><p>{loadError}</p><button className="gj-cta gj-cta--compact garments-text-control" onClick={() => void load()}>Try again</button></div>
          : !manifest ? <p className="garments-sr-only" role="status">Loading archive...</p>
          : issues.length === 0 ? <div className="garments-message"><h2>{routeSlug ? "This edition is unavailable." : archive ? "No archived editions." : "No issues published yet."}</h2><Link className="gj-cta gj-cta--compact garments-text-control" href="/garments">Newsstand</Link><a href="https://www.grandmajazz.com/products/">Visit the shop</a></div>
          : <>
            {routeSlug && !issues.some(i => i.slug === routeSlug) && <p role="alert">This issue is unavailable. <Link href="/garments">Return to the newsstand</Link></p>}
            {fallbackReason && <p className="garments-preview" role="status">{fallbackReason}</p>}
            {fallback ? <AccessibleReader issue={issue} issues={issues} onSelect={select} onClose={closeFallback} /> :
              <section className={`garments-stage${issues.length > 4 ? " garments-rack-stage" : ""}`} aria-label="Garments newsstand">
                <Suspense fallback={<p className="garments-sr-only" role="status">Preparing newsstand...</p>}>
                  <Scene ref={scene} issues={issues} initialSlug={routeSlug} callbacks={{
                    status: next => {
                      setStatus(next);
                      if (next.mode === "browsing") { setReaderArrived(false); setBackdrop(null); }
                      else if (next.mode === "selecting" || next.mode === "reading") setReaderArrived(true);
                    },
                    centreTap: chrome.toggle,
                    backdrop: setBackdrop,
                    hint: setHint,
                    selected: slug => { lastSlug.current = slug; if (locationRef.current !== `${base}/${slug}`) navigate(`${base}/${slug}`); },
                    closed: () => {
                      if (locationRef.current !== base) navigate(base, { replace: true });
                      requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`[data-issue="${lastSlug.current}"]`)?.focus({ preventScroll: true }));
                    },
                    fallback: () => { setFallbackReason("3D is unavailable. All pages are available below."); setFallback(true); },
                  }} />
                </Suspense>
                {status.mode === "loading" && <p className="garments-stage-status" role="status">Preparing pages...</p>}
                {status.mode === "browsing" && !!status.coversPending && !status.error && <p className="garments-sr-only" role="status">Preparing covers...</p>}
                {status.error && <div className="garments-stage-status" role="alert"><p>{status.error}</p>{!immersive && <button className="gj-cta gj-cta--compact garments-text-control" onClick={() => scene.current?.command("retry")}>Retry</button>}</div>}
              </section>}
            <div className="garments-under-shelves">
              <div className="garments-discovery-actions">
              <a className="gj-cta gj-cta--compact garments-social-cta" aria-label="Garments on Instagram" title="Ask us about availability on Instagram" href={GARMENTS_INSTAGRAM_PROFILE} target="_blank" rel="noopener noreferrer"><InstagramButtonLogo size={14} strokeWidth={2} /><span>Instagram</span></a>
              <FitSizingDisclosure />
              <details ref={editionsMenu} className="garments-edition-details"><summary className="gj-cta gj-cta--quiet gj-cta--compact garments-text-control" lang={language}>{newsstand.editions}</summary>
                <div className="garments-edition-panel">
                {!status.slug && <nav className="garments-tabs" aria-label="Publication collection"><Link className="gj-cta gj-cta--compact garments-text-control" href="/garments" aria-current={!archive ? "page" : undefined} lang={language}>{newsstand.newsstand}</Link><Link className="gj-cta gj-cta--compact garments-text-control" href="/garments/archive" aria-current={archive ? "page" : undefined} lang={language}>{newsstand.archive}</Link></nav>}
                {!fallback && !immersive && <div className="garments-controls garments-reader-tools" aria-label="Reader controls">
                  {!immersive && control("Return to newsstand", <ArrowLeft />, () => scene.current?.command("close"), !issue || ["closing", "returning"].includes(status.mode))}
                  {control("Previous page", <ChevronLeft />, () => scene.current?.command("previous"), !issue || busy || status.globalPage === 0 || status.zoom > 1)}
                  <output className="garments-position" aria-live="polite">{issue ? status.pageType === "cover" ? "Cover" : `${status.page} / ${Math.max(1, status.count - 1)}` : "Newsstand"}</output>
                  {control("Next page", <ChevronRight />, () => scene.current?.command("next"), !issue || busy || (status.globalPage ?? 0) >= (status.globalCount ?? 1) - 1 || status.zoom > 1)}
                  {control("Accessible reader", <BookOpen />, openAccessibleReader)}
                  <a className="gj-cta gj-cta--icon garments-control" aria-label="Garments on Instagram" title="Garments on Instagram" target="_blank" rel="noopener noreferrer" href={GARMENTS_INSTAGRAM_PROFILE}><InstagramButtonLogo strokeWidth={2} /></a>
                </div>}
                {fallback && !immersive && <div className="garments-controls garments-reader-tools"><button className="gj-cta gj-cta--compact garments-text-control" onClick={() => { setFallbackReason(""); setStatus(browsing); setReaderArrived(false); setFallback(false); }}><RotateCcw /> 3D reader</button></div>}
                {!fallback && <div className="garments-issue-list" aria-label="Issues">
                  {issues.map(i => <button key={i.slug} data-issue={i.slug} className="garments-issue-link" onFocus={() => scene.current?.focus(i.slug)} onBlur={() => scene.current?.focus(null)} onClick={() => select(i.slug)} disabled={!!status.slug || busy}>
                    <span className="garments-edition-meta"><span>{i.isDevelopmentFixture ? "Development specimen" : `Issue ${i.issueNumber}`}</span><EditionStatus edition={i} /></span><strong>{i.title}</strong>
                    {i.publicationDate && <time dateTime={i.publicationDate}>{i.publicationDate}</time>}
                  </button>)}
                </div>}
                </div>
              </details>
              </div>
            </div>
          </>}
      </main>
      <PublicSiteFooter />
    </div>
  );
}
function DesktopPageTurns({ disabled, onTurn }: { disabled: boolean; onTurn: (action: "previous" | "next") => void }) {
  const { language } = useSiteLanguage();
  const hintId = useId();
  return <nav className="garments-desktop-turns" aria-label={garmentsText(language, "pageTurns")} lang={language}>
    <button type="button" aria-label={garmentsText(language, "previousPage")} aria-describedby={hintId}
      className="garments-desktop-turn garments-desktop-turn-prev" aria-disabled={disabled} onClick={() => { if (!disabled) onTurn("previous"); }}>
      <ChevronLeft aria-hidden="true" />
    </button>
    <button type="button" aria-label={garmentsText(language, "nextPage")} aria-describedby={hintId}
      className="garments-desktop-turn garments-desktop-turn-next" aria-disabled={disabled} onClick={() => { if (!disabled) onTurn("next"); }}>
      <ChevronRight aria-hidden="true" />
    </button>
    <span id={hintId} className="garments-desktop-turn-hint">{garmentsText(language, "dragOrClick")}</span>
  </nav>;
}
const domesticPilotSlug = "edition-141715bd";
function EditionPurchase({ slug }: { slug:string }) {
  const { language } = useSiteLanguage();
  const [state, setState] = useState("hidden");
  const [currency, setCurrency] = useState("THB");
  const field = useId();
  useEffect(() => {
    if (window.parent === window) return;
    const receive = (event: MessageEvent) => {
      if (event.origin === window.location.origin && event.source === window.parent &&
          event.data?.type === "gj:garments-result" && event.data.slug === slug)
        setState(event.data.state);
    };
    window.addEventListener("message", receive);
    window.parent.postMessage({ type: "gj:garments-status", slug }, window.location.origin);
    const focus = () => window.parent.postMessage({ type: "gj:garments-status", slug }, window.location.origin);
    window.addEventListener("focus", focus);
    return () => { window.removeEventListener("message", receive); window.removeEventListener("focus", focus); };
  }, [slug]);
  if (state === "hidden") return null;
  if (state === "sold") return <p role="status" lang={language}>{garmentsText(language, "soldNotice")}</p>;
  return <section className="garments-purchase-cue" lang={language}>
    <p><strong>{garmentsText(language, "happy")}</strong> {garmentsText(language, "happyDetails")}</p>
    <p>{garmentsText(language, slug === domesticPilotSlug ? "shipping" : "studio")}</p>
    <label htmlFor={field}>{garmentsText(language, "payIn")} </label><select id={field} value={currency} onChange={event => setCurrency(event.currentTarget.value)}>
      {checkoutCurrencies.map(([code]) => <option key={code} value={code}>{garmentsCurrencyLabel(language, code)}</option>)}
    </select>
    <button type="button" className="gj-cta gj-cta--compact" disabled={state !== "ready" && state !== "added"} onClick={() => {
      setState("adding");
      window.parent.postMessage({ type: "gj:garments-add", slug, currency }, window.location.origin);
    }}>{garmentsText(language, state === "added" ? "open" : state === "adding" ? "adding" : "add")}</button>
    <p aria-live="polite">{state === "unavailable" ? garmentsText(language, "unavailable") : state === "added" ? garmentsText(language, "added") : ""}</p>
  </section>;
}
function PickupDisclosure({ edition, showStaticStatus }: { edition: GarmentsIssue; showStaticStatus: boolean }) {
  const { language } = useSiteLanguage();
  const details = useRef<HTMLDetailsElement>(null);
  const panelId = useId();
  const [expanded, setExpanded] = useState(false);
  const [liveSold, setLiveSold] = useState(false);
  const pickup = garmentsPickup(edition);
  useEffect(() => {
    const slug = edition.slug;
    if (!pickup || window.parent === window) return;
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent ||
          event.data?.type !== "gj:garments-result" || event.data.slug !== slug) return;
      if (event.data.state === "sold") setLiveSold(true);
    };
    const refresh = () => window.parent.postMessage({ type: "gj:garments-status", slug }, window.location.origin);
    window.addEventListener("message", receive);
    window.addEventListener("focus", refresh);
    refresh();
    return () => { window.removeEventListener("message", receive); window.removeEventListener("focus", refresh); };
  }, [edition.slug, Boolean(pickup)]);
  if (liveSold) return <span className="garments-edition-status" data-sale-status="sold" lang={language}>{garmentsText(language, "sold")}</span>;
  if (!pickup) return showStaticStatus ? <EditionStatus edition={edition} /> : null;
  return <>
    <button type="button" className="garments-edition-status garments-pickup-status" data-sale-status="not-sold"
      lang={language} title={garmentsText(language, "pickupDetails")} aria-expanded={expanded} aria-controls={panelId}
      onPointerDown={event => event.stopPropagation()} onPointerUp={event => event.stopPropagation()}
      onClick={event => {
        event.stopPropagation();
        if (details.current) details.current.open = !details.current.open;
      }} onKeyDown={event => {
        if (event.key !== "Escape" || !details.current?.open) return;
        event.preventDefault();
        event.stopPropagation();
        details.current.open = false;
      }}>{garmentsText(language, "available")}</button>
    <details ref={details} className="garments-pickup-disclosure" onKeyDown={event => {
      if (event.key !== "Escape" || !event.currentTarget.open) return;
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.open = false;
      event.currentTarget.querySelector("summary")?.focus();
    }} onToggle={event => {
      setExpanded(event.currentTarget.open);
      if (event.currentTarget.open) event.currentTarget.parentElement?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach(detail => {
        if (detail !== event.currentTarget) detail.open = false;
      });
    }}>
      <summary className="gj-cta gj-cta--compact" lang={language} aria-label={`${pickup.price} · ${garmentsText(language, "pickupDetails")} · ${garmentsEditionLabel(language, edition.issueNumber)}`} aria-controls={panelId}>{pickup.price}</summary>
      <div id={panelId} className="garments-pickup-panel"><GarmentsPickupDetails {...pickup} issueNumber={edition.issueNumber}>{expanded && <EditionPurchase slug={edition.slug} />}</GarmentsPickupDetails></div>
    </details>
  </>;
}
function FitSizingDisclosure({ inReader = false }: { inReader?: boolean }) {
  return <details className={`garments-fit-sizing${inReader ? " garments-fit-sizing-reader" : ""}`} onKeyDown={event => {
    if (event.key !== "Escape" || !event.currentTarget.open) return;
    event.stopPropagation();
    event.currentTarget.open = false;
    event.currentTarget.querySelector("summary")?.focus();
  }} onToggle={event => {
    if (!inReader || !event.currentTarget.open) return;
    const pickup = event.currentTarget.parentElement?.querySelector<HTMLDetailsElement>(".garments-pickup-disclosure");
    if (pickup) pickup.open = false;
  }}>
    <summary className="gj-cta gj-cta--quiet gj-cta--compact garments-text-control"><FitSizingLabel /></summary>
    <FitSizingNote className="garments-fit-panel" />
  </details>;
}
function EditionStatus({ edition }: { edition: GarmentsIssue }) {
  const { language } = useSiteLanguage();
  const status = editionSaleStatus(edition);
  if (!status) return null;
  return <span className="garments-edition-status" data-sale-status={status} lang={language}
    title={status === "not-sold" ? garmentsText(language, "confirmAvailability") : undefined}>
    {garmentsText(language, status === "sold" ? "sold" : "available")}
  </span>;
}
function AccessibleReader({ issue, issues, onSelect, onClose }: { issue?: GarmentsIssue; issues: GarmentsIssue[]; onSelect: (slug: string) => void; onClose: () => void }) {
  const content = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (issue) content.current?.querySelector<HTMLElement>(`[data-chapter="${issue.slug}"]`)?.scrollIntoView({ block: "start" });
  }, [issue?.slug]);
  if (!issue) return <div className="garments-fallback-shelves">{shelfRails(issues, true).lanes.map((lane, row) => <div key={row} className="garments-fallback-list" aria-label={`Shelf ${row + 1}`}>{lane.map(i => <button key={i.slug} className="garments-issue-link" onClick={() => onSelect(i.slug)}><img src={i.cover.thumbnail || i.cover.image} alt="" /><span className="garments-edition-meta"><span>Issue {i.issueNumber}</span><EditionStatus edition={i} /></span><strong>{i.title}</strong></button>)}</div>)}</div>;
  const rowIssues = shelfReadingOrder(issues, issue.slug);
  const archive = buildMasterArchive(rowIssues);
  return <article className="garments-fallback">
    <button className="gj-cta gj-cta--compact garments-text-control" onClick={onClose}><ArrowLeft /> Return to newsstand</button>
    <h2>Garments editions</h2>
    <ol ref={content} id="garments-row-start">{archive.pages.map((p, i) => {
      const pageIssue = rowIssues.find(candidate => candidate.slug === p.issueSlug) || issue;
      return <li key={`${p.issueId}-${p.id}-${i}`} data-chapter={p.pageType === "cover" ? p.issueSlug : undefined}>
      <h3>Issue {p.issueNumber} · {p.pageType === "cover" ? "Cover" : `${p.localPageIndex + 1} / ${p.localPageCount}`} · {p.title}{p.pageType === "cover" && <EditionStatus edition={pageIssue} />}</h3>
      <ReaderPaperFace page={p} issue={pageIssue} />
      {p.fixture?.photo && <img src={p.fixture.photo} alt={p.alt} loading="lazy" />}
      <p>{p.text || p.alt}</p>
    </li>; })}</ol>
    <a className="gj-cta gj-cta--compact garments-text-control" href="#garments-row-start">Back to the first edition</a>
  </article>;
}
