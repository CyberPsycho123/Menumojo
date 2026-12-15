import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your Orders",
  robots: {
    index: false,
    follow: false,
  },
};

export default function OrdersLayout({
  children,
}: Readonly<{ children: ReactNode }>): ReactNode {
  return children;
}
