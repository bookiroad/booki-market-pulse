import type { Metadata } from "next";
import "./globals.css";

const deploymentUrl = process.env.SITE_URL
  ?? (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(deploymentUrl),
  title: "Booki Market Pulse",
  description: "Live crypto market-condition dashboard for global liquidity, sentiment, and Korea market breadth.",
  applicationName: "Booki Market Pulse",
  openGraph: {
    title: "Booki Market Pulse",
    description: "Is this a real bull market, or just a short-term rally?",
    type: "website",
    images: [{ url: "/og.png", width: 1731, height: 909, alt: "Booki Market Pulse dashboard preview" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Booki Market Pulse",
    description: "Live crypto market condition dashboard.",
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
