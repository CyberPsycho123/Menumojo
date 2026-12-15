import type { Metadata } from "next";
import "./globals.css";
import { siteUrl } from "./config/site";

const socialImage = siteUrl
  ? [
      {
        url: new URL("/opengraph-image", siteUrl),
        width: 1200,
        height: 630,
        alt: "MenuMojo — discover good food nearby",
      },
    ]
  : undefined;

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: "MenuMojo | Discover Great Food Near You",
    template: "%s | MenuMojo",
  },
  description:
    "Discover neighborhood restaurants, explore delicious dishes, and find your next favorite meal with MenuMojo.",
  applicationName: "MenuMojo",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "MenuMojo",
    title: "MenuMojo | Discover Great Food Near You",
    description:
      "Find neighborhood favorites, browse delicious dishes, and order your next great meal with MenuMojo.",
    ...(socialImage ? { images: socialImage } : {}),
  },
  twitter: {
    card: "summary_large_image",
    title: "MenuMojo | Discover Great Food Near You",
    description:
      "Find neighborhood favorites, browse delicious dishes, and order your next great meal with MenuMojo.",
    ...(socialImage ? { images: socialImage.map(({ url }) => url) } : {}),
  },
};

export default function RootLayout({ children }: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#f6f5f0" />
      </head>
      <body>{children}</body>
    </html>
  );
}
