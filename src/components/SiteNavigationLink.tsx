"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GOOGLE_MAPS_URL } from "@/lib/businessDetails";
import { trackDirections } from "@/lib/publicConversionAnalytics";
import type { AnchorHTMLAttributes } from "react";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; directionsPlacement?: "visit" };

// Public sections share the persistent shell and its music player.
export function SiteNavigationLink({ href, directionsPlacement, onClick, ...props }: Props) {
  const pathname = usePathname();
  if (href === GOOGLE_MAPS_URL) {
    return <a href={href} {...props} onClick={event => {
      onClick?.(event);
      if (!event.defaultPrevented && pathname) trackDirections(pathname, directionsPlacement ?? "footer");
    }} />;
  }
  if (!href.startsWith("/") || href.startsWith("//")) {
    return <a href={href} {...props} onClick={onClick} />;
  }
  return <Link href={href} {...props} onClick={onClick} />;
}
