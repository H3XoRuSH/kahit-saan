import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const departureMono = localFont({
  src: "./fonts/DepartureMono-Regular.woff2",
  variable: "--font-mono-departure",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://kahit-saan.bygab.dev"),
  title: "Kahit Saan | Pick a Spot with Friends",
  description: "The anti-indecision group decider.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Kahit Saan",
    title: "Kahit Saan | Pick a Spot with Friends",
    description: "The anti-indecision group decider.",
  },
  twitter: {
    card: "summary",
    title: "Kahit Saan | Pick a Spot with Friends",
    description: "The anti-indecision group decider.",
  },
  icons: {
    icon: [
      { url: "/icons/tab-icon.png" },
      { url: "/icon.png" },
    ],
    shortcut: "/icons/tab-icon.png",
    apple: "/icons/tab-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFFBF2",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${departureMono.variable} h-full antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
