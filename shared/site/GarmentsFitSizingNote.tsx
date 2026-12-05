'use client';
import { GARMENTS_INSTAGRAM_MESSAGE, GARMENTS_INSTAGRAM_PROFILE, garmentsText } from "./garmentsText";
import { useSiteLanguage } from "./useSiteLanguage";
export { GARMENTS_INSTAGRAM_PROFILE } from "./garmentsText";

export function FitSizingLabel() {
  const { language } = useSiteLanguage();
  return <span lang={language}>{garmentsText(language, "fit")}</span>;
}
export function FitSizingNote({ className }: { className?: string }) {
  const { language } = useSiteLanguage();
  return <div className={className} lang={language}>
    <p>{garmentsText(language, "fitHow")}</p>
    <p>{garmentsText(language, "measurements")}</p>
    <a className="garments-fit-message" href={GARMENTS_INSTAGRAM_MESSAGE} target="_blank" rel="noopener noreferrer">{garmentsText(language, "ask")}</a>
    <a className="garments-fit-profile" href={GARMENTS_INSTAGRAM_PROFILE} target="_blank" rel="noopener noreferrer">{garmentsText(language, "profile")}</a>
  </div>;
}
