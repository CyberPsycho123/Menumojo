"use client";

import type { JSX } from "react";
import DashboardShell from "./components/DashboardShell";
import OverviewMetrics from "./components/OverviewMetrics";
import ProductInventory from "./components/ProductInventory";
import { useRestaurant } from "./components/RestaurantProvider";

export default function Home(): JSX.Element {
  const { owner } = useRestaurant();
  return <DashboardShell active="Overview">
    <main className="mx-auto max-w-[1500px] px-4 pb-24 pt-7 sm:px-7 sm:pt-9 lg:px-10 lg:pb-14">
      <div className="mb-7"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#78927b]">Owner workspace</p><h1 className="mt-2 text-[clamp(1.8rem,4vw,2.5rem)] font-semibold leading-tight tracking-[-.06em]">Welcome, {owner?.username ?? "owner"}<span className="ml-2 text-[#bc9a61]">✦</span></h1></div>
      <OverviewMetrics />
      <div className="mt-6"><ProductInventory eyebrow="Your menu" title="Menu inventory" /></div>
    </main>
  </DashboardShell>;
}
