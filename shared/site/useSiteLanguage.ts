'use client';

import { useSyncExternalStore } from 'react';
import { isSiteLanguage, suggestLanguage, type SiteLanguage } from './siteLocale';

const STORAGE_KEY = 'gj-site-language';
const CHANGE_EVENT = 'gj:site-language';
let fallback: SiteLanguage | null = null;

function getStoredLanguage(): SiteLanguage | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (isSiteLanguage(value)) return value;
  } catch { /* Private browsing and storage restrictions are supported. */ }
  return fallback;
}
const getSuggestion = () => suggestLanguage(window.navigator.languages || [window.navigator.language]);
const noLanguage = () => null;

function subscribe(callback: () => void) {
  function storage(event: StorageEvent) {
    if (event.key === STORAGE_KEY || event.key === null) {
      fallback = null;
      callback();
    }
  }
  window.addEventListener('storage', storage);
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener('languagechange', callback);
  return () => {
    window.removeEventListener('storage', storage);
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener('languagechange', callback);
  };
}

export function setSiteLanguage(value: SiteLanguage) {
  if (!isSiteLanguage(value)) return;
  fallback = value;
  try { window.localStorage.setItem(STORAGE_KEY, value); } catch { /* Keep the choice for this session. */ }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useSiteLanguage() {
  const stored = useSyncExternalStore(subscribe, getStoredLanguage, noLanguage);
  const suggested = useSyncExternalStore(subscribe, getSuggestion, noLanguage);
  return { language: stored || 'en', suggestion: stored ? null : suggested };
}
