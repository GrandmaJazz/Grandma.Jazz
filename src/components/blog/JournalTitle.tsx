import { BrandText } from "./BrandText";
import { journalTitleAccent } from "@/lib/journalDesign";
export function JournalTitle({ title, slug }: { title: string; slug: string }) {
  const accent = journalTitleAccent(title, slug);
  const at = accent ? title.toLowerCase().indexOf(accent.toLowerCase()) : -1;
  if (at < 0) return <BrandText text={title} linked />;
  return (
    <>
      <BrandText text={title.slice(0, at)} linked />
      <span className="accent">
        <BrandText text={title.slice(at, at + accent.length)} linked />
      </span>
      <BrandText text={title.slice(at + accent.length)} linked />
    </>
  );
}
