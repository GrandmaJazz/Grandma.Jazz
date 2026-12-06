// src/app/events/layout.tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free Saturday Quiz in Kamala, Phuket",
  description:
    "Join our free Saturday quiz in Kamala, Phuket, at 4:20 pm on scheduled dates. Meet new people, enjoy coffee and reserve your seat at Grandma Jazz.",
  keywords:
    "Grandma Jazz events, live music Phuket, jazz nights Kamala, quiz night Phuket, cannabis cafe events Thailand",
  alternates: {
    canonical: "/events/",
  },
  openGraph: {
    title: "Free Saturday Quiz in Kamala, Phuket | Grandma Jazz",
    description:
      "Free Saturday quiz sessions at 4:20 pm in Kamala, Phuket, plus occasional performances.",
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
      "Free Saturday quiz sessions at 4:20 pm in Kamala, Phuket.",
  },
};

export default function EventsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

