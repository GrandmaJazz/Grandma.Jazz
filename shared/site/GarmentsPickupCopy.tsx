'use client';
import type { ReactNode } from "react";
import { GARMENTS_INSTAGRAM_MESSAGE, GARMENTS_INSTAGRAM_PROFILE, garmentsEditionLabel, garmentsText } from "./garmentsText";
import { useSiteLanguage } from "./useSiteLanguage";

export function GarmentsPickupDetails({ name, price, issueNumber, children }: { name: string; price: string; issueNumber: string; children?: ReactNode }) {
  const { language } = useSiteLanguage();
  return <>
    <p lang={language} className="garments-pickup-price">{price}</p>
    <p lang={language}><strong lang="en">{name}</strong> · {garmentsEditionLabel(language, issueNumber)}<br />{garmentsText(language, "studio")}</p>
    {children}
    <p lang={language}>{garmentsText(language, "care")}</p>
    <p lang={language}><strong className="garments-pickup-accent">{garmentsText(language, "give")}</strong> {garmentsText(language, "giveTo")}</p>
    <a lang={language} className="gj-cta gj-cta--compact" href={GARMENTS_INSTAGRAM_MESSAGE} target="_blank" rel="noopener noreferrer">{garmentsText(language, "askPickup")}</a>
    <a lang={language} className="garments-pickup-profile" href={GARMENTS_INSTAGRAM_PROFILE} target="_blank" rel="noopener noreferrer">{garmentsText(language, "profile")}</a>
  </>;
}
