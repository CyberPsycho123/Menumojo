"use client";

import Link from "next/link";
import { useState, type JSX, type ReactNode } from "react";
import { backendConfig } from "../config/connection";
import { useRestaurant } from "./RestaurantProvider";
import RestaurantAuthNotice from "./RestaurantAuthNotice";

const navigation = [
  { label: "Overview", href: "/", icon: "◫" },
  { label: "Products", href: "/products", icon: "▦" },
  { label: "Orders", href: "/orders", icon: "▤" },
  { label: "Delivery", href: "/delivary", icon: "➜" },
  { label: "Reviews", href: "/reviews", icon: "☆" },
  { label: "Settings", href: "/settings", icon: "⚙" },
];

export default function DashboardShell({ active, children }: { active: string; children: ReactNode }): JSX.Element {
  const { owner } = useRestaurant();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function logout(): Promise<void> {
    if (!backendConfig.server) {
      setLogoutError("Restaurant service is not configured.");
      return;
    }
    setIsLoggingOut(true);
    setLogoutError("");
    try {
      const response = await fetch(`${backendConfig.server}/ownerauth/logout`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Unable to sign out. Please try again.");
      window.location.replace("/login");
    } catch (error: unknown) {
      setLogoutError(error instanceof Error ? error.message : "Unable to sign out. Please try again.");
      setIsLoggingOut(false);
    }
  }

  return <div className="min-h-screen bg-[#f5f7f3] text-[#26352c]">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-[#e7ece5] bg-white px-5 py-6 lg:flex">
      <Link href="/" className="flex items-center gap-3 px-2">
        <span className="flex size-10 items-center justify-center rounded-[14px] bg-[#df6044] text-white shadow-[0_5px_12px_-5px_rgba(223,96,68,0.75)] transition-transform duration-200 group-hover:-rotate-3 group-hover:scale-105">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="size-[22px]"
          >
            <path
              d="M5 4v6a3 3 0 0 0 6 0V4M8 4v16m8-16v16m0-16c2.2 2 3 4.1 3 6.3H16"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
            />
          </svg>
        </span><span><b className="block text-[15px] tracking-[-.04em]">menumojo</b><small className="block text-[9px] font-semibold uppercase tracking-[.17em] text-[#91a095]">Partner studio</small></span></Link>
      <p className="mt-10 px-3 text-[9px] font-bold uppercase tracking-[.18em] text-[#a3ada4]">Workspace</p>
      <nav aria-label="Dashboard" className="mt-3 space-y-1">{navigation.map((item) => <Link key={item.href} href={item.href} aria-current={active === item.label ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-xs font-semibold transition ${active === item.label ? "bg-[#edf3ec] text-[#365c40]" : "text-[#7b887e] hover:bg-[#f6f8f5] hover:text-[#385943]"}`}><span className="w-5 text-center text-base">{item.icon}</span>{item.label}</Link>)}</nav>
      <div className="mt-auto" />
      <div className="relative mt-5">
        <button type="button" aria-expanded={profileMenuOpen} aria-haspopup="menu" onClick={() => { setProfileMenuOpen((open) => !open); setLogoutError(""); }} className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-[#f4f7f2]">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#edf3eb] text-[#52745b]">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="8" r="3.25" /><path strokeLinecap="round" strokeLinejoin="round" d="M5.5 20a6.5 6.5 0 0 1 13 0" /></svg>
          </span>
          <span className="min-w-0"><b className="block truncate text-xs">{owner?.username ?? "Restaurant owner"}</b><small className="block truncate text-[10px] text-[#8a968c]">Restaurant owner</small></span>
          <span aria-hidden="true" className="ml-auto text-xs text-[#8a968c]">⌄</span>
        </button>
        {profileMenuOpen ? <div role="menu" className="absolute bottom-full left-0 z-40 mb-2 w-full rounded-xl border border-[#e7ece5] bg-white p-2 shadow-[0_16px_40px_-20px_rgba(37,55,40,.35)]">
          <p className="truncate px-3 py-2 text-[10px] text-[#89958b]">{owner?.email}</p>
          {logoutError ? <p role="alert" className="px-3 py-2 text-[10px] text-[#a74434]">{logoutError}</p> : null}
          <button type="button" role="menuitem" disabled={isLoggingOut} onClick={() => void logout()} className="w-full rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#a34e43] transition hover:bg-[#fff4f1] disabled:opacity-60">{isLoggingOut ? "Signing out…" : "Log out"}</button>
        </div> : null}
      </div>
    </aside>
    <div className="lg:pl-[248px]">
      <RestaurantAuthNotice />
      {children}
    </div>
    <nav aria-label="Mobile dashboard" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-[#e3e9e1] bg-white/95 px-1 pb-[max(env(safe-area-inset-bottom),4px)] pt-2 backdrop-blur lg:hidden">{navigation.map((item) => <Link key={item.href} href={item.href} aria-current={active === item.label ? "page" : undefined} className={`flex flex-col items-center gap-1 py-1 text-[9px] font-semibold ${active === item.label ? "text-[#42674a]" : "text-[#909b91]"}`}><span className="text-base leading-5">{item.icon}</span>{item.label}</Link>)}</nav>
  </div>;
}
