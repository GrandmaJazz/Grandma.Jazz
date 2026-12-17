'use client';

import { useEffect, useId, useRef, useState, type ElementType } from 'react';
import { navigationLabels, siteLanguages } from './siteLocale';
import { setSiteLanguage, useSiteLanguage } from './useSiteLanguage';
import { visitLanguageFromPath, visitLanguages, visitPath } from './visitLocale';
import './language-select.css';

export function LanguageSelect({
  showMore = true,
  placement = 'end',
  pathname,
  linkComponent: NavigationLink = 'a',
}: { showMore?: boolean; placement?: 'end' | 'start' | 'up' | 'inline'; pathname?: string; linkComponent?: ElementType } = {}) {
  const { language: siteLanguage, suggestion } = useSiteLanguage();
  const visitLanguage = visitLanguageFromPath(pathname || '');
  const language = visitLanguage || siteLanguage;
  const choices = visitLanguage ? visitLanguages : siteLanguages;
  const labels = language === 'ar'
    ? { language: 'لغة صفحة الزيارة', suggested: 'مقترحة', more: 'لغات أخرى…' }
    : navigationLabels(language);
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef(false);
  const currentName = choices.find(([code]) => code === language)?.[1] || siteLanguages[0][1];
  function closeAndFocus() {
    setOpen(false);
    button.current?.focus();
  }
  useEffect(() => {
    if (!open) return;
    if (pendingFocus.current) {
      pendingFocus.current = false;
      list.current?.querySelector<HTMLElement>('[aria-pressed="true"], [aria-current="page"]')?.focus();
    }
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside, true);
    return () => document.removeEventListener('pointerdown', closeOutside, true);
  }, [open]);
  useEffect(() => {
    if (!open || placement !== 'up') return;
    const anchor = button.current;
    const panel = list.current;
    if (!anchor || !panel) return;
    const viewport = window.visualViewport;
    const fit = () => {
      const rect = anchor.getBoundingClientRect();
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportBottom = viewportTop + (viewport?.height ?? window.innerHeight);
      // The fixed wrapper still receives hits while the bar is visually slid away.
      const headerBottom = document.querySelector('.gj-site-header-wrap')?.getBoundingClientRect().bottom ?? 0;
      const above = rect.top - Math.max(viewportTop, headerBottom) - 14;
      const below = viewportBottom - rect.bottom - 14;
      const openBelow = above < 100 && below > above;
      panel.dataset.popupSide = openBelow ? 'down' : 'up';
      panel.style.setProperty('--gj-language-panel-room', Math.max(0, openBelow ? below : above) + 'px');
    };
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('scroll', fit, { capture: true, passive: true });
    viewport?.addEventListener('resize', fit);
    viewport?.addEventListener('scroll', fit);
    return () => {
      window.removeEventListener('resize', fit);
      window.removeEventListener('scroll', fit, true);
      viewport?.removeEventListener('resize', fit);
      viewport?.removeEventListener('scroll', fit);
      panel.style.removeProperty('--gj-language-panel-room');
      delete panel.dataset.popupSide;
    };
  }, [open, placement]);
  return (
    <div ref={root} className="gj-language-picker" data-placement={placement} lang={language}
      onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={event => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
          closeAndFocus();
          return;
        }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        if (!open && !event.key.startsWith('Arrow')) return;
        event.preventDefault();
        if (!open) { pendingFocus.current = true; setOpen(true); return; }
        const options = Array.from(list.current?.querySelectorAll<HTMLElement>('[data-language-item]') || []);
        if (!options.length) return;
        const index = options.indexOf(document.activeElement as HTMLElement);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
          : index < 0 ? event.key === 'ArrowDown' ? 0 : options.length - 1
          : (index + (event.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length;
        options[next]?.focus();
      }}>
      <button ref={button} type="button" className="gj-cta gj-cta--quiet gj-cta--compact gj-language-trigger"
        aria-label={labels.language + ': ' + currentName} aria-expanded={open} aria-controls={id}
        onClick={() => setOpen(!open)}>
        <span lang={language}>{currentName}</span>
        <svg aria-hidden="true" className="gj-language-chevron" width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="m3.5 5.5 3.5 3.5 3.5-3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div ref={list} id={id} className="gj-language-panel" hidden={!open} role="group" aria-label={labels.language}>
        <ul className="gj-language-list">
          {choices.map(([code, native]) => {
            const selected = code === language;
            const content = <>
              <span lang={code}>{native}</span>
              {suggestion === code && <span className="gj-language-suggestion" lang={language}>{labels.suggested}</span>}
              {selected && <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M2.5 7 5.5 10 11.5 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>}
            </>;
            return <li key={code}>{visitLanguage ? (
              <NavigationLink href={visitPath(code)} hrefLang={code} className="gj-language-choice" data-language-item
                aria-current={selected ? 'page' : undefined}
                onClick={() => { if (code !== 'ar') setSiteLanguage(code); closeAndFocus(); }}>
                {content}
              </NavigationLink>
            ) : (
              <button type="button" className="gj-language-choice" data-language-item aria-pressed={selected}
                onClick={() => { if (code !== 'ar') setSiteLanguage(code); closeAndFocus(); }}>
                {content}
              </button>
            )}</li>;
          })}
          {showMore && <li className="gj-language-more"><a className="gj-language-choice" data-language-item href="/language/">
            <span>{labels.more}</span><span aria-hidden="true">→</span>
          </a></li>}
        </ul>
      </div>
    </div>
  );
}
