import type { Metadata } from "next";
import { Bai_Jamjuree } from "next/font/google";

const baiJamjuree = Bai_Jamjuree({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-body-raw",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Portafolio de branding, desarrollo web y audiovisual",
};

export default function TrabajosLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className={baiJamjuree.variable}>{children}</div>;
}
