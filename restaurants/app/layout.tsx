import type { Metadata } from "next";
import { RestaurantProvider } from "./components/RestaurantProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "MenuMojo | Restaurant dashboard",
  description: "Manage your MenuMojo restaurant, menu, and orders.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-full flex flex-col"><RestaurantProvider>{children}</RestaurantProvider></body>
    </html>
  );
}
