"use client";

import type { JSX } from "react";
import { money } from "../data/dashboard";
import { useRestaurant } from "./RestaurantProvider";

export default function OverviewMetrics(): JSX.Element | null {
  const { restaurant, owner } = useRestaurant();
  if (!owner) return null;

  const restaurantName = owner.restaurant_name?.trim() || restaurant?.name?.trim();
  const metrics = [
    ...(restaurantName ? [{ label: "Your restaurant", value: restaurantName, note: "Owner account", icon: "⌂" }] : []),
    ...(restaurant ? [{ label: "Total revenue", value: money(restaurant.Revenue ?? 0), note: "Food subtotal from delivered orders", icon: "₹" }] : []),
  ];

  return <section aria-label="Your restaurant overview" className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map((metric) => <article key={metric.label} className="min-w-0 rounded-[19px] border border-[#e9ede7] bg-white p-4 sm:p-5"><div className="flex items-center justify-between"><span className="text-[10px] font-semibold text-[#839087]">{metric.label}</span><span className="flex size-8 items-center justify-center rounded-[11px] bg-[#edf4eb] text-sm text-[#54795a]">{metric.icon}</span></div><p className="mt-4 truncate text-lg font-semibold tracking-[-.04em]">{metric.value}</p><p className="mt-1 truncate text-[10px] text-[#a0aaa0]">{metric.note}</p></article>)}</section>;
}
