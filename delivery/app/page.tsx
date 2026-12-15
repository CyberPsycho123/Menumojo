"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useDeliverySession, type DeliveryOrder, type DeliveryOrdersResponse } from "./components/DeliverySessionProvider";
import { backendConfig } from "./config/connection";
import { account } from "./config/appwriteconfig";
import PlaceVerificationModal from "./components/PlaceVerificationModal";

type OrderFilter = "Everything" | "In progress" | "Delivered";

const apiBase = backendConfig.server;
const filters: OrderFilter[] = ["Everything", "In progress", "Delivered"];
const statusStyle: Record<DeliveryOrder["status"], string> = {
  Preparing: "bg-[#fff2cf] text-[#8c6200]",
  "On the way": "bg-[#ddf7c0] text-[#355900]",
  Delivered: "bg-[#eeeafa] text-[#655d80]",
  Cancelled: "bg-[#ffe3dc] text-[#a44235]",
};

function formatDate(value: string): string {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "Date unavailable";
  const indiaTime = new Date(timestamp + 330 * 60 * 1000);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const hour24 = indiaTime.getUTCHours();
  const hour12 = hour24 % 12 || 12;
  const minute = indiaTime.getUTCMinutes().toString().padStart(2, "0");
  return `${indiaTime.getUTCDate()} ${months[indiaTime.getUTCMonth()]}, ${hour12}:${minute} ${hour24 >= 12 ? "PM" : "AM"}`;
}

function formatCurrency(value: number): string {
  const rounded = Math.round(value);
  const digits = Math.abs(rounded).toString();
  const grouped = digits.length <= 3 ? digits : `${digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${digits.slice(-3)}`;
  return `₹${rounded < 0 ? "−" : ""}${grouped}`;
}

function isActive(order: DeliveryOrder): boolean {
  return order.status === "Preparing" || order.status === "On the way";
}

function Icon({ name, className = "size-4" }: { name: "search" | "pin" | "phone" | "clock" | "bag" | "arrow" | "refresh"; className?: string }) {
  const paths: Record<typeof name, ReactNode> = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1Z" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    bag: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
    arrow: <><path d="M7 17 17 7" /><path d="M8 7h9v9" /></>,
    refresh: <><path d="M20 7v5h-5" /><path d="M4.9 9a7.5 7.5 0 0 1 12.4-2L20 12M4 17v-5h5" /><path d="M19.1 15a7.5 7.5 0 0 1-12.4 2L4 12" /></>,
  };
  return <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function RouteMap({ compact = false }: { compact?: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 360 210" className={`w-full ${compact ? "max-w-[250px]" : "max-w-[390px]"}`} fill="none">
    <path d="M-8 42 368 184M36-12l-42 244M145-12 94 222M276-12l-46 234M-12 126 368 50M-4 196 368 112" stroke="currentColor" strokeOpacity=".12" strokeWidth="11" />
    <path d="M38 170c34-24 52-35 83-20 25 12 31-41 68-37 23 3 24 29 49 20 22-8 23-54 74-70" stroke="#20174b" strokeOpacity=".12" strokeWidth="13" strokeLinecap="round" />
    <path d="M38 170c34-24 52-35 83-20 25 12 31-41 68-37 23 3 24 29 49 20 22-8 23-54 74-70" stroke="#6449e8" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 0" />
    <circle cx="38" cy="170" r="12" fill="#dcff63" stroke="#fff" strokeWidth="4" />
    <circle cx="189" cy="113" r="9" fill="#ff8b75" stroke="#fff" strokeWidth="4" />
    <circle cx="312" cy="63" r="12" fill="#dcff63" stroke="#fff" strokeWidth="4" />
    <path d="m302 54 10 9 10-9" stroke="#20174b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

function Brand({ inverse = false }: { inverse?: boolean }) {
  return <a href="/" className="flex items-center gap-3" aria-label="MenuMojo delivery home"><span className={`relative flex size-10 items-center justify-center rounded-[15px] text-xl font-black ${inverse ? "bg-[#dcff63] text-[#6449e8]" : "bg-[#6449e8] text-white"}`}><span>m</span><span className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-[#faf9ff] bg-[#dcff63]" /></span><span><span className={`block text-[14px] font-extrabold tracking-[-.04em] ${inverse ? "text-white" : "text-[#20174b]"}`}>menu<span className={inverse ? "text-[#dcff63]" : "text-[#6449e8]"}>mojo</span></span><span className={`mt-0.5 block text-[8px] font-bold uppercase tracking-[.18em] ${inverse ? "text-white/60" : "text-[#9691aa]"}`}>Delivery crew</span></span></a>;
}

export default function Home() {
  const { person, orders, setSession, setOrders, clearSession } = useDeliverySession();
  const [isRestoringSession, setIsRestoringSession] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<OrderFilter>("Everything");
  const [search, setSearch] = useState("");
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const [placeChallenge, setPlaceChallenge] = useState<{ orderId: string; email: string; userId: string; tokenId: string } | null>(null);
  const [requestingPlaceOrder, setRequestingPlaceOrder] = useState<string | null>(null);

  const activeCount = useMemo(() => orders.filter(isActive).length, [orders]);
  const completedCount = useMemo(() => orders.filter((order) => order.status === "Delivered").length, [orders]);
  const visibleOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orders.filter((order) => {
      const byFilter = filter === "Everything" || (filter === "In progress" ? isActive(order) : order.status === "Delivered");
      const bySearch = !term || [order._id, order.restaurant, order.customerName, order.deliveryAddress].some((value) => value.toLowerCase().includes(term));
      return byFilter && bySearch;
    });
  }, [orders, filter, search]);

  useEffect(() => {
    if (person) {
      setIsRestoringSession(false);
      return;
    }
    if (!apiBase) {
      setIsRestoringSession(false);
      return;
    }

    let isMounted = true;
    void fetch(`${apiBase}/deliveryauth/session`, { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        const data: DeliveryOrdersResponse = await response.json();
        if (!isMounted) return;
        if (response.ok && data.success && data.person && Array.isArray(data.orders)) {
          setSession(data.person, data.orders, data.person.email);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (isMounted) setIsRestoringSession(false);
      });

    return () => { isMounted = false; };
  }, [person, setSession]);

  async function loadAssignedOrders(): Promise<void> {
    if (!apiBase) {
      setError("Delivery service is not configured. Set NEXT_PUBLIC_SERVER_URL and restart the app.");
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      const response = await fetch(`${apiBase}/deliveryauth/session`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      const data: DeliveryOrdersResponse = await response.json();
      if (!response.ok || !data.success || !data.person || !Array.isArray(data.orders)) throw new Error(data.message ?? "Could not verify your delivery details.");
      setSession(data.person, data.orders, data.person.email);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load assigned orders.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function requestPlaceCode(order: DeliveryOrder): Promise<void> {
    setError("");
    setRequestingPlaceOrder(order._id);
    try {
      const user = await account.get();
      if (!user.email || user.email.toLowerCase() !== person?.email.toLowerCase()) {
        throw new Error("Your Appwrite account does not match this delivery profile. Please sign in again.");
      }
      const token = await account.createEmailToken({ userId: user.$id, email: user.email });
      setPlaceChallenge({ orderId: order._id, email: user.email, userId: user.$id, tokenId: token.$id });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not send a verification code.");
    } finally {
      setRequestingPlaceOrder(null);
    }
  }

  async function copyPhone(phone: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedPhone(phone);
      window.setTimeout(() => setCopiedPhone(null), 1600);
    } catch {
      setError("Could not copy the phone number. Please select and copy it manually.");
    }
  }

  async function signOut(): Promise<void> {
    setIsSubmitting(true);
    setError("");
    try {
      if (!backendConfig.server) throw new Error("Delivery service is not configured. Please try again later.");
      const response = await fetch(`${backendConfig.server}/deliveryauth/logout`, {
        method: "POST",
        credentials: "include",
        cache: "no-store",
      });
      const data: { success?: boolean; message?: string } = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message ?? "Unable to sign out. Please try again.");
      await account.deleteSession("current").catch(() => undefined);
      clearSession();
      setSearch("");
      setFilter("Everything");
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : "Unable to sign out. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isRestoringSession) {
    return <main className="grid min-h-screen place-items-center bg-[#f2efff] px-5 text-sm font-semibold text-[#645a8c]">Restoring your delivery desk…</main>;
  }

  return <main className="min-h-screen bg-[#f2efff] text-[#20174b]">
    {placeChallenge ? <PlaceVerificationModal {...placeChallenge} onClose={() => setPlaceChallenge(null)} onPlaced={(orderId) => setOrders(orders.map((order) => order._id === orderId ? { ...order, status: "Delivered" } : order))} /> : null}
    <header className="sticky top-0 z-20 border-b border-[#e4dff8] bg-[#faf9ff]/90 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8"><Brand />{person ? <div className="flex items-center gap-2.5"><span className="hidden text-right sm:block"><span className="block text-[11px] font-bold">{person.username}</span><span className="text-[9px] text-[#8d87a8]">On the crew</span></span><span className="flex size-9 items-center justify-center rounded-full bg-[#dcff63] text-xs font-black uppercase text-[#20174b]">{person.username.slice(0, 1)}</span><button type="button" onClick={() => void signOut()} disabled={isSubmitting} className="ml-1 rounded-full border border-[#d8d2ee] bg-white px-3.5 py-2 text-[10px] font-bold text-[#5f5685] transition hover:border-[#6449e8] hover:text-[#6449e8]">Sign out</button></div> : <Link href="/login" className="rounded-full bg-[#20174b] px-4 py-2.5 text-[9px] font-extrabold uppercase tracking-[.12em] text-white transition hover:bg-[#6449e8]">Crew sign in <span aria-hidden="true" className="ml-2 text-[#dcff63]">↗</span></Link>}</div>
    </header>

    <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8 sm:py-9">
      {person ? <>
        <section className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
          <div className="relative isolate flex min-h-[245px] flex-col justify-between overflow-hidden rounded-[30px] bg-[#dcff63] p-6 sm:p-8 lg:min-h-[280px]">
            <div aria-hidden="true" className="absolute -right-7 -top-4 -z-10 w-[48%] opacity-90 sm:right-4 sm:top-0"><RouteMap /></div>
            <div><p className="inline-flex items-center gap-2 rounded-full bg-[#20174b] px-3 py-1.5 text-[8px] font-extrabold uppercase tracking-[.15em] text-white"><span className="size-1.5 rounded-full bg-[#dcff63]" /> Dispatch radar</p><h1 className="mt-5 max-w-[470px] text-[clamp(2.3rem,5.4vw,4.1rem)] font-black leading-[.9] tracking-[-.075em]">Good things<br />are moving<span className="text-[#6449e8]">.</span></h1></div>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-[10px] font-bold text-[#403b5a]"><span className="rounded-full bg-white/70 px-3 py-1.5">Hey, {person.username}</span><span className="rounded-full bg-white/70 px-3 py-1.5">{orders.length} assigned {orders.length === 1 ? "order" : "orders"}</span><span className="rounded-full bg-white/70 px-3 py-1.5">India time · IST</span></div>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-rows-2">
            <div className="flex flex-col justify-between rounded-[26px] bg-[#6449e8] p-5 text-white sm:p-6"><span className="text-[8px] font-extrabold uppercase tracking-[.18em] text-white/65">Still on the move</span><span className="text-4xl font-black tracking-[-.08em]">{activeCount.toString().padStart(2, "0")}</span><span className="text-[10px] text-white/70">Preparing or on the way</span></div>
            <div className="flex flex-col justify-between rounded-[26px] bg-[#fffefa] p-5 ring-1 ring-inset ring-[#e4dff8] sm:p-6"><span className="text-[8px] font-extrabold uppercase tracking-[.18em] text-[#9891b1]">Delivered safe</span><span className="text-4xl font-black tracking-[-.08em] text-[#20174b]">{completedCount.toString().padStart(2, "0")}</span><span className="text-[10px] text-[#89839d]">Completed assignments</span></div>
            <div className="col-span-2 flex items-center justify-between rounded-[26px] bg-[#ff8b75] px-5 py-4 text-[#331e42] sm:px-6"><div><p className="text-[8px] font-extrabold uppercase tracking-[.18em] text-[#63384a]/70">Your next step</p><p className="mt-1 text-sm font-extrabold">Check the customer details before setting off.</p></div><span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/50 text-xl">↗</span></div>
          </div>
        </section>

        <section className="mt-9 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-[9px] font-extrabold uppercase tracking-[.19em] text-[#8f83c1]">Route queue / 01</p><h2 className="mt-1 text-2xl font-black tracking-[-.06em]">Your assignments<span className="ml-2 text-sm font-bold text-[#aaa4be]">{visibleOrders.length}</span></h2></div><div className="flex gap-2"><label className="relative block min-w-0 flex-1 sm:w-60"><span className="sr-only">Search orders</span><Icon name="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#9b95b2]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find an order or customer" className="min-h-10 w-full rounded-full border border-[#ded9f0] bg-[#fffefa] pl-9 pr-3 text-[10px] outline-none placeholder:text-[#a8a3b8] focus:border-[#6449e8]" /></label><button type="button" onClick={() => void loadAssignedOrders()} disabled={isSubmitting} aria-label="Refresh orders" className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[#ded9f0] bg-[#fffefa] text-[#6449e8] transition hover:bg-[#6449e8] hover:text-white disabled:opacity-50"><Icon name="refresh" className={isSubmitting ? "size-4 animate-spin" : "size-4"} /></button></div></div>
            <div className="mt-4 flex gap-1 rounded-full bg-[#e7e2fa] p-1" aria-label="Filter orders">{filters.map((option) => <button key={option} type="button" aria-pressed={filter === option} onClick={() => setFilter(option)} className={`min-h-8 flex-1 rounded-full px-3 text-[9px] font-extrabold transition ${filter === option ? "bg-white text-[#6449e8] shadow-sm" : "text-[#8a83a6] hover:text-[#514477]"}`}>{option}{option === "In progress" ? ` ${activeCount}` : option === "Delivered" ? ` ${completedCount}` : ""}</button>)}</div>
            {error ? <p role="alert" className="mt-4 rounded-xl border border-[#f3c7c2] bg-[#fff2f0] px-4 py-3 text-xs text-[#a44235]">{error}</p> : null}
            {isSubmitting && !orders.length ? <div className="mt-4 space-y-3">{[1, 2].map((item) => <div key={item} className="h-44 animate-pulse rounded-[22px] bg-white/70" />)}</div> : visibleOrders.length ? <div className="mt-4 space-y-3">
              {visibleOrders.map((order, index) => <article key={order._id} className="relative overflow-hidden rounded-[22px] border border-[#e4dff8] bg-[#fffefa] p-4 shadow-[0_12px_35px_-30px_rgba(66,48,120,.5)] transition hover:border-[#c1b5fa] sm:p-5"><div className="absolute inset-y-0 left-0 w-1.5 bg-[#6449e8]" />
                <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-[14px] bg-[#ede9ff] text-xs font-black text-[#6449e8]">{(index + 1).toString().padStart(2, "0")}</span><div><p className="font-mono text-[8px] font-bold tracking-[.14em] text-[#aaa4be]">#{order._id.slice(-8).toUpperCase()}</p><h3 className="mt-0.5 text-sm font-extrabold text-[#292047]">{order.restaurant}</h3><p className="mt-1 flex items-center gap-1 text-[9px] text-[#9690aa]"><Icon name="clock" className="size-3" />{formatDate(order.placedAt)}</p></div></div><span className={`rounded-full px-2.5 py-1.5 text-[8px] font-extrabold uppercase tracking-[.08em] ${statusStyle[order.status]}`}>{order.status}</span></div>
                <div className="mt-4 grid gap-4 border-t border-dashed border-[#e4dff8] pt-4 sm:grid-cols-[1fr_auto] sm:items-center"><div className="flex min-w-0 gap-3"><span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-[#f2efff] text-[#6449e8]"><Icon name="pin" className="size-3.5" /></span><div className="min-w-0"><p className="text-[8px] font-extrabold uppercase tracking-[.13em] text-[#9690aa]">Deliver to</p><p className="mt-1 text-sm font-bold leading-5 text-[#292047]">{order.customerName}</p><p className="mt-1 text-[11px] leading-5 text-[#59546e]">{order.deliveryAddress}</p></div></div><div className="flex flex-wrap items-center gap-2 sm:justify-end"><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.deliveryAddress)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#ede9ff] px-3 text-[9px] font-extrabold text-[#6449e8] transition hover:bg-[#ded7ff]">Map <Icon name="arrow" className="size-3" /></a><div className="inline-flex min-h-9 items-center gap-2 rounded-full bg-[#f4f1fc] px-3"><Icon name="phone" className="size-3 text-[#77708f]" /><span className="text-[10px] font-semibold text-[#514b66]">{order.customerPhone}</span><button type="button" aria-label={`Copy ${order.customerName}'s phone number`} onClick={() => void copyPhone(order.customerPhone)} className="rounded-full bg-white px-2 py-1 text-[8px] font-extrabold text-[#6449e8] transition hover:bg-[#ede9ff]">{copiedPhone === order.customerPhone ? "Copied" : "Copy"}</button></div>{order.status === "Delivered" ? <button type="button" disabled aria-label="Order placed and delivered" className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full bg-[#3b82f6] px-4 text-[9px] font-extrabold text-white"><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-3.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m4 10 4 4 8-8" /></svg>Placed</button> : <button type="button" onClick={() => void requestPlaceCode(order)} disabled={requestingPlaceOrder === order._id} className="inline-flex min-h-9 items-center justify-center rounded-full bg-[#dcff63] px-4 text-[9px] font-extrabold text-[#34441b] transition hover:bg-[#d0f650] disabled:cursor-wait disabled:opacity-60">{requestingPlaceOrder === order._id ? "Sending code…" : "Place"}</button>}</div></div>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-3"><div className="flex min-w-0 flex-1 items-start gap-2"><Icon name="bag" className="mt-0.5 size-3.5 shrink-0 text-[#aaa4be]" /><p className="text-[10px] leading-5 text-[#767087]">{order.items.map((item) => `${item.quantity}× ${item.name}`).join(" · ")}</p></div><div className="text-right"><p className="text-[8px] font-bold uppercase tracking-[.1em] text-[#aaa4be]">{order.paymentMethod}</p><p className="mt-0.5 text-xs font-black text-[#292047]">{formatCurrency(order.total)}</p></div></div>
              </article>)}
            </div> : <div className="mt-4 rounded-[22px] border border-dashed border-[#d5ceef] bg-white/55 px-5 py-14 text-center"><span className="mx-auto flex size-12 items-center justify-center rounded-[18px] bg-[#ede9ff] text-[#6449e8]"><Icon name={search.trim() ? "search" : "bag"} className="size-5" /></span><h3 className="mt-3 text-sm font-extrabold">{search.trim() ? "No order found" : filter === "Everything" ? "Your queue is clear" : `No ${filter.toLowerCase()} orders`}</h3><p className="mx-auto mt-1 max-w-xs text-[10px] leading-5 text-[#9690aa]">{search.trim() ? "Try a different customer, restaurant, or address." : "When a restaurant assigns an order to you, it will land here."}</p></div>}
          </div>

          <aside className="rounded-[26px] border border-[#ded9f0] bg-[#e9e4fb] p-4 sm:p-5"><div className="flex items-center justify-between"><div><p className="text-[8px] font-extrabold uppercase tracking-[.17em] text-[#8a80b5]">Route preview</p><h3 className="mt-1 text-sm font-black">A little overview</h3></div><span className="rounded-full bg-[#dcff63] px-2.5 py-1 text-[8px] font-extrabold uppercase tracking-[.08em] text-[#465924]">Live list</span></div><div className="mt-3 overflow-hidden rounded-[20px] bg-[#f7f5ff] p-2 text-[#c5bedf]"><RouteMap compact /></div><div className="mt-4 space-y-3"><div className="flex items-center justify-between border-b border-[#d8d2ee] pb-3"><span className="text-[10px] font-semibold text-[#77708f]">Orders in progress</span><span className="text-xs font-black text-[#292047]">{activeCount}</span></div><div className="flex items-center justify-between"><span className="text-[10px] font-semibold text-[#77708f]">Delivered today</span><span className="text-xs font-black text-[#292047]">{completedCount}</span></div></div><p className="mt-4 rounded-xl bg-white/65 px-3 py-2.5 text-[9px] leading-4 text-[#827b9b]">The map illustration is a route motif. Tap <strong className="text-[#6449e8]">Map</strong> on an order for its destination.</p></aside>
        </section>
        <footer className="mt-8 flex flex-col justify-between gap-2 border-t border-[#ded9f0] pt-4 text-[9px] font-semibold text-[#a09ab5] sm:flex-row"><span>MenuMojo Delivery Crew</span><span>Need a hand? Contact your restaurant manager.</span></footer>
      </> : <>
        <section className="relative isolate overflow-hidden rounded-[32px] bg-[#20174b] px-6 py-8 text-white shadow-[0_35px_90px_-45px_rgba(45,31,100,.55)] sm:px-10 sm:py-10 lg:min-h-[540px] lg:px-14 lg:py-12">
          <div aria-hidden="true" className="pointer-events-none absolute -right-36 -top-40 -z-10 size-[520px] rounded-full border border-white/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 right-[18%] -z-10 size-[440px] rounded-full bg-[#6449e8]/50 blur-3xl" />
          <div className="relative flex items-center justify-between"><Brand inverse /><span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[8px] font-extrabold uppercase tracking-[.16em] text-white/65">For the people on the move</span></div>
          <div className="relative mt-12 grid items-center gap-10 lg:mt-14 lg:grid-cols-[1.05fr_.95fr]">
            <div className="max-w-2xl"><p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[.17em] text-[#dcff63]"><span className="size-1.5 rounded-full bg-[#dcff63]" /> MenuMojo delivery crew</p><h1 className="mt-6 text-[clamp(3.2rem,8vw,6.8rem)] font-black leading-[.83] tracking-[-.095em]">Good food.<br />Good route.<br /><span className="text-[#dcff63]">Good you.</span></h1><p className="mt-6 max-w-md text-sm leading-6 text-white/65 sm:text-base">Your shift, your stops, all in one clear place. Check assignments and reach every customer with confidence.</p><div className="mt-8 flex flex-wrap items-center gap-3"><Link href="/login" className="inline-flex min-h-12 items-center gap-3 rounded-full bg-[#dcff63] px-5 text-[10px] font-extrabold uppercase tracking-[.12em] text-[#20174b] transition hover:-translate-y-0.5 hover:bg-[#d2f553]">Sign in to your route <span aria-hidden="true" className="text-base">→</span></Link><a href="#how-it-works" className="inline-flex min-h-12 items-center rounded-full border border-white/20 px-5 text-[10px] font-bold text-white/75 transition hover:bg-white/10">How it works</a></div></div>
            <div className="relative mx-auto w-full max-w-[470px]">
              <div className="absolute -left-2 top-4 z-10 rounded-2xl border border-white/60 bg-white p-3 text-[#20174b] shadow-xl sm:-left-8"><p className="text-[8px] font-extrabold uppercase tracking-[.14em] text-[#9a94af]">Your route</p><p className="mt-1 text-sm font-black">One stop at a time<span className="text-[#6449e8]">.</span></p></div>
              <div className="overflow-hidden rounded-[30px] border border-white/15 bg-[#f7f5ff] p-4 text-[#b7afdb] shadow-[0_25px_65px_-30px_rgba(0,0,0,.5)] sm:p-7"><RouteMap /></div>
              <div className="absolute -bottom-4 right-3 rounded-2xl bg-[#ff8b75] px-4 py-3 text-[#331e42] shadow-lg sm:right-7"><p className="text-[8px] font-extrabold uppercase tracking-[.14em] text-[#63384a]/65">Delivery, simplified</p><p className="mt-1 text-xs font-black">Details right when you need them</p></div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="py-14 sm:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-[9px] font-extrabold uppercase tracking-[.2em] text-[#8f83c1]">A smoother shift</p><h2 className="mt-2 text-3xl font-black tracking-[-.07em] sm:text-4xl">Everything you need<br className="hidden sm:block" /> to make the handoff.</h2></div><p className="max-w-sm text-xs leading-5 text-[#858098]">Get your assignments, find the customer details, and keep your deliveries moving.</p></div>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            <article className="rounded-[24px] border border-[#e4dff8] bg-[#fffefa] p-5 sm:p-6"><span className="flex size-10 items-center justify-center rounded-[14px] bg-[#ede9ff] text-lg font-black text-[#6449e8]">01</span><h3 className="mt-5 text-sm font-black">See your queue</h3><p className="mt-2 text-xs leading-5 text-[#858098]">Your restaurant assignments come together in one easy-to-scan list.</p></article>
            <article className="rounded-[24px] border border-[#e4dff8] bg-[#fffefa] p-5 sm:p-6"><span className="flex size-10 items-center justify-center rounded-[14px] bg-[#dcff63] text-lg font-black text-[#465924]">02</span><h3 className="mt-5 text-sm font-black">Know the details</h3><p className="mt-2 text-xs leading-5 text-[#858098]">Customer name, phone, destination, and order information stay close at hand.</p></article>
            <article className="rounded-[24px] border border-[#e4dff8] bg-[#fffefa] p-5 sm:p-6"><span className="flex size-10 items-center justify-center rounded-[14px] bg-[#ffe2dc] text-lg font-black text-[#a44235]">03</span><h3 className="mt-5 text-sm font-black">Move with confidence</h3><p className="mt-2 text-xs leading-5 text-[#858098]">Open directions or call the customer directly from an assignment.</p></article>
          </div>
        </section>

        <section className="mb-5 flex flex-col items-start justify-between gap-5 rounded-[28px] bg-[#dcff63] p-6 sm:flex-row sm:items-center sm:p-8"><div><p className="text-[9px] font-extrabold uppercase tracking-[.18em] text-[#617332]">Ready when you are</p><h2 className="mt-2 text-2xl font-black tracking-[-.06em] text-[#20174b]">Let’s get your route started.</h2></div><Link href="/login" className="inline-flex min-h-11 items-center gap-3 rounded-full bg-[#20174b] px-5 text-[9px] font-extrabold uppercase tracking-[.12em] text-white transition hover:bg-[#6449e8]">Crew sign in <span aria-hidden="true" className="text-[#dcff63]">→</span></Link></section>
        <footer className="flex flex-col justify-between gap-2 border-t border-[#ded9f0] py-5 text-[9px] font-semibold text-[#a09ab5] sm:flex-row"><span>MenuMojo Delivery Crew</span><span>Need a hand? Contact your restaurant manager.</span></footer>
      </>}
    </div>
  </main>;
}
