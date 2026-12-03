import type { CSSProperties } from "react";
import { readerPaperGrain } from "./brandPaper";
import type { GarmentsIssue, GarmentsPageAsset } from "./issues";

export function ReaderPaperFace({ page, issue }: { page: GarmentsPageAsset; issue: GarmentsIssue }) {
  if (!page.image && !page.blank) return null;
  const grain = readerPaperGrain(page, issue);
  const black = (page.blankColor || issue.blankColor) === "black";
  return (
    <div className={`garments-paper-face${page.image ? "" : " garments-paper-face--blank"}`}
      data-paper-grain={grain ? "on" : undefined}
      style={grain ? { "--garments-grain-opacity": grain } as CSSProperties : undefined}>
      {page.image ? <img src={page.image} alt={page.alt} loading="lazy"
        onError={e => { e.currentTarget.alt = `Image unavailable. ${page.alt}`; }} />
        : <div className={`garments-blank-page${black ? " is-black" : ""}`}
          role="img" aria-label={page.alt} style={{ aspectRatio: `${issue.width} / ${issue.height}` }} />}
    </div>
  );
}
