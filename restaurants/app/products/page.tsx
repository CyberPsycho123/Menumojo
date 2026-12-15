import type { JSX } from "react";
import DashboardShell from "../components/DashboardShell";
import ProductInventory from "../components/ProductInventory";

export default function ProductsPage(): JSX.Element {
  return <DashboardShell active="Products"><main className="mx-auto max-w-[1500px] px-4 pb-24 pt-7 sm:px-7 sm:pt-9 lg:px-10 lg:pb-14">
    <div className="mb-7"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#78927b]">Owner workspace <span className="px-1 text-[#c1c9c0]">/</span> Menu management</p><h1 className="mt-2 text-[clamp(1.8rem,4vw,2.5rem)] font-semibold tracking-[-.06em]">Products</h1><p className="mt-1.5 text-xs text-[#89958b]">Manage the restaurant listing and menu items connected to your owner account.</p></div>
    <ProductInventory eyebrow="Menu inventory" title="All products" />
  </main></DashboardShell>;
}
