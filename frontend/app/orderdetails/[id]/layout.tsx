import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Order Details",
  robots: {
    index: false,
    follow: false,
  },
};

export default function OrderDetailsLayout({
  children,
}: Readonly<{ children: ReactNode }>): ReactNode {
  return children;
}
