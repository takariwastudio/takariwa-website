import type { Metadata } from "next";
import { Bai_Jamjuree } from "next/font/google";

const baiJamjuree = Bai_Jamjuree({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-body-raw",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Blog de diseño, desarrollo web y audiovisual",
  description:
    "Artículos sobre diseño, desarrollo web, producción audiovisual y el proceso creativo de Takariwa Studio desde Maracay.",
  openGraph: {
    title: "Blog de diseño, desarrollo web y audiovisual | Takariwa Studio",
    description:
      "Artículos sobre diseño, desarrollo web, producción audiovisual y el proceso creativo de Takariwa Studio desde Maracay.",
    url: "https://takariwa.studio/blog",
    siteName: "Takariwa Studio",
  },
};

export default function BlogLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className={baiJamjuree.variable}>{children}</div>;
}
