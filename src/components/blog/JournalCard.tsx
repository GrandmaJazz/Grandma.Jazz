"use client";
import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import Link from "next/link";
import { BrandText } from "./BrandText";
import { journalCoverFocal } from "@/lib/journalCoverFocal";
import { journalDesign, journalCategory, journalTitleAccent, type CoverPart } from "@/lib/journalDesign";
export interface JournalCardPost {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  images: { path: string; caption: string }[];
  tags: string[];
  minutes: number;
}
export function JournalCard({
  post,
  index,
  className = "",
  onOpen,
}: {
  post: JournalCardPost;
  index: number;
  className?: string;
  onOpen?: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const heading = title.current;
    if (!heading) return;
    let active = true;
    let width = -1;
    const fit = () => {
      if (!active) return;
      heading.style.fontSize = "";
      for (
        let i = 0;
        i < 3 && heading.scrollWidth > heading.clientWidth + 1;
        i++
      ) {
        heading.style.fontSize = `${((parseFloat(getComputedStyle(heading).fontSize) * heading.clientWidth) / heading.scrollWidth) * 0.98}px`;
      }
    };
    const observer = new ResizeObserver(() => {
      if (heading.clientWidth !== width) {
        width = heading.clientWidth;
        fit();
      }
    });
    observer.observe(heading);
    fit();
    document.fonts.ready.then(fit);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, []);
  // Preserve authored cover copy; for new stories highlight a topic-bearing
  // word rather than arbitrarily colouring the last two words or brand name.
  const accent = journalTitleAccent(post.title, post.slug);
  const at = accent ? post.title.toLowerCase().indexOf(accent.toLowerCase()) : -1;
  const fallback: CoverPart[] = at >= 0 ? [
    { text: post.title.slice(0, at) },
    { text: post.title.slice(at, at + accent.length), accent: true },
    { text: post.title.slice(at + accent.length) },
  ] : [{text:post.title}];
  const curatedParts = journalDesign[post.slug]?.parts;
  const parts = curatedParts ? curatedParts.map((part, i) => ({
    ...part,
    text: i > 0 && !/\s$/.test(curatedParts[i - 1].text) && !/^\s/.test(part.text)
      ? ` ${part.text}` : part.text,
  })) : fallback;
  const focal = journalCoverFocal[post.slug];
  const accentIndex = parts.findIndex(part => part.accent);
  return (
    <Link
      href={`/blogs/${post.slug}/`}
      className={`cover ${className}`}
      onClick={onOpen}
      aria-label={`Read ${post.title}`}
    >
      {post.images[0] && (
        <img
          className="cover-photo"
          style={focal ? ({
            "--gj-cover-focal": focal.desktop,
            "--gj-cover-focal-narrow": focal.mobile,
            "--gj-cover-fit": focal.fit || "cover",
          } as CSSProperties) : undefined}
          src={post.images[0].path}
          alt={post.images[0].caption || post.title}
          loading={index < 2 ? "eager" : "lazy"}
        />
      )}
      <div className="topline">
        <span>
          {String(index + 1).padStart(2, "0")} / {journalCategory(post)}
        </span>
        <span>{post.minutes} MIN</span>
      </div>
      <div className="covertext">
        <h2 ref={title}>
          {parts.map((part, i) => i === accentIndex ? (
            <span key={i} className="cover-title-accent"><BrandText text={part.text} /></span>
          ) : (
            <Fragment key={i}><BrandText text={part.text} /></Fragment>
          ))}
        </h2>
        <p className="summary">
          <BrandText text={post.excerpt} />
        </p>
        <div className="read">
          <span>Read the story</span>
          <span className="arrow" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M7 7h10v10" /></svg>
          </span>
        </div>
      </div>
    </Link>
  );
}
