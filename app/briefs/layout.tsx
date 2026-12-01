import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function BriefsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
