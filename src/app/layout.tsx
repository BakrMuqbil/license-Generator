import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "مولّد التراخيص | مدير موزعي الإنترنت",
  description: "أداة محلية لإنشاء تراخيص أجهزة مدير موزعي الإنترنت.",
  applicationName: "مولّد التراخيص",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#2449d8",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
