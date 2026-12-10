"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GOOGLE_MAPS_URL } from "@/lib/businessDetails";
import { trackDirections } from "@/lib/publicConversionAnalytics";
import type { AnchorHTMLAttributes } from "react";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; "data-gj-directions"?: "visit" | "footer" };

// Public sections share the persistent shell and its music player.
export function SiteNavigationLink({ href, "data-gj-directions": placement, onClick, ...props }: Props) {
  const pathname = usePathname();
  if (href === GOOGLE_MAPS_URL && placement) {
    return <a href={href} {...props} onClick={event => {
      onClick?.(event);
      if (!event.defaultPrevented && pathname) trackDirections(pathname, placement);
    }} />;
  }
  if (!href.startsWith("/") || href.startsWith("//")) {
    return <a href={href} {...props} onClick={onClick} />;
  }
  return <Link href={href} {...props} onClick={onClick} />;
}
