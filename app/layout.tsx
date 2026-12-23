import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ORNAMENT_VARS } from "@/lib/ornament";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

/** Public address for link previews. Vercel fills this in at build time. */
const site = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  openGraph: { type: "website", siteName: "Kantong", locale: "id_ID" },
  twitter: { card: "summary_large_image" },
  title: "Kantong",
  description: "Keuangan pribadi dengan sistem amplop: lihat berapa yang aman dipakai hari ini.",
  applicationName: "Kantong",
  appleWebApp: { capable: true, title: "Kantong", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f4f1" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1018" },
  ],
};

/* Applies the saved theme before first paint so there is no flash. */
const themeScript = `try{var t=localStorage.getItem('kantong:theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={jakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased" style={ORNAMENT_VARS}>{children}</body>
    </html>
  );
}
