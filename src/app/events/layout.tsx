// src/app/events/layout.tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free Saturday Quiz in Kamala, Phuket",
  description:
    "Come solo or bring friends to our free English-language quiz in Kamala, Phuket. See Saturday dates and reserve your seat for 4:20 pm at Grandma Jazz.",
  alternates: {
    canonical: "/events/",
  },
  openGraph: {
    title: "Free Saturday Quiz in Kamala, Phuket | Grandma Jazz",
    description:
      "Come solo or bring friends to our free English-language quiz in Kamala, Phuket. See Saturday dates and reserve your seat for 4:20 pm at Grandma Jazz.",
    url: "https://www.grandmajazz.com/events/",
    siteName: "Grandma Jazz",
    type: "website",
    images: [
      {
        url: "/images/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Saturday quiz sessions at Grandma Jazz, Kamala, Phuket",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@grandma_jazz",
    title: "Free Saturday Quiz in Kamala, Phuket | Grandma Jazz",
    description:
      "Come solo or bring friends to our free English-language quiz in Kamala, Phuket. See Saturday dates and reserve your seat for 4:20 pm at Grandma Jazz.",
  },
};

export default function EventsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

