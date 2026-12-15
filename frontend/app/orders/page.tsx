"use client";

import Link from "next/link";
import { useEffect, useState, type JSX } from "react";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { type Order, type OrderStatus } from "../data/orders";
import { formatCurrency, resolveRestaurantImageUrl } from "../data/restaurants";
import { backendConfig } from "../config/connection";
import { useRouter } from "next/navigation";

type OrdersResponse = { success?: boolean; message?: string; orders?: Order[] };

type OrderFilter = "All orders" | "In progress" | "Delivered" | "Cancelled";

const filters: OrderFilter[] = [
  "All orders",
  "In progress",
  "Delivered",
  "Cancelled",
];

const statusStyles: Record<OrderStatus, string> = {
  Preparing: "bg-[#fff1dc] text-[#9b6829]",
  "On the way": "bg-[#eaf1e4] text-[#4f7847]",
  Delivered: "bg-[#eaf1e4] text-[#4f7847]",
  Cancelled: "bg-[#fbe9e5] text-[#b74e3d]",
};

function isInProgress(status: OrderStatus): boolean {
  return status === "Preparing" || status === "On the way";
}

function matchesFilter(order: Order, filter: OrderFilter): boolean {
  switch (filter) {
    case "All orders":
      return true;
    case "In progress":
      return isInProgress(order.status);
    case "Delivered":
      return order.status === "Delivered";
    case "Cancelled":
      return order.status === "Cancelled";
  }
}

function deliveryStatusMessage(status: OrderStatus): string {
  switch (status) {
    case "Preparing":
      return "The restaurant is preparing your order.";
    case "On the way":
      return "Your order is on its way.";
    case "Delivered":
      return "Your order has been delivered.";
    case "Cancelled":
      return "This order has been cancelled.";
  }
}

export default function OrdersPage(): JSX.Element {
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState<OrderFilter>("All orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadOrders(): Promise<void> {
      if (!backendConfig.server) {
        setLoadError("The order service is not configured.");
        setIsLoading(false);
        return;
      }
      try {
        const response = await fetch(`${backendConfig.server}/order`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        const data: OrdersResponse = await response.json();
        if (!response.ok || !data.success || !data.orders) {
          throw new Error(data.message ?? "Unable to load your orders.");
        }
        setOrders(data.orders.map((order) => ({
          ...order,
            _id: String(order._id),
        })));
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setLoadError(error instanceof Error ? error.message : "Unable to load your orders.");
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }
    void loadOrders();
    return () => controller.abort();
  }, [router]);

  const currentOrders = orders.map((order) => ({
    ...order,
    status: order.status,
    placedAt: new Date(order.placedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }),
  }));
  const visibleOrders = currentOrders.filter((order) => matchesFilter(order, activeFilter));

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#fffdf9] text-[#29251f]">
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-14 lg:px-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-bold tracking-[0.17em] text-[#df6044]">
                EVERY BITE, RIGHT HERE
              </p>
              <h1 className="mt-2 text-[clamp(2.4rem,7vw,3.8rem)] font-semibold leading-none tracking-[-0.07em]">
                Your orders
              </h1>
              <p className="mt-3 text-sm text-[#81786d]">
                The good stuff you&apos;ve been looking forward to.
              </p>
            </div>
            <Link
              href="/home#restaurants"
              className="inline-flex min-h-11 w-fit items-center justify-center gap-2 rounded-full bg-[#29251f] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#df6044] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] sm:text-sm"
            >
              Order something good
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          {loadError ? (
            <p role="status" className="mt-4 text-xs text-[#b74e3d]">
              {loadError}
            </p>
          ) : null}

          <div
            aria-label="Filter orders"
            className="mt-8 flex gap-2 overflow-x-auto pb-2 sm:mt-10 sm:flex-wrap sm:overflow-visible sm:pb-0"
          >
            {filters.map((filter) => {
              const isActive = activeFilter === filter;

              return (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveFilter(filter)}
                  className={`shrink-0 rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] sm:px-5 sm:text-sm ${
                    isActive
                      ? "border-[#29251f] bg-[#29251f] text-white cursor-pointer"
                      : "border-[#eae5dc] bg-white text-[#625b51] hover:border-[#df6044]/40 hover:text-[#df6044] cursor-pointer"
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>

          <section aria-label={`${activeFilter} list`} aria-live="polite" className="mt-5">
            {isLoading ? (
              <div aria-hidden="true" className="grid animate-pulse gap-4 lg:grid-cols-2">
                {Array.from({ length: 2 }, (_, index) => <div key={index} className="h-48 rounded-[22px] border border-[#eee9e1] bg-white" />)}
              </div>
            ) : visibleOrders.length > 0 ? (
              <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
                {visibleOrders.map((order) => (
                  <article
                    key={order._id}
                    className="overflow-hidden rounded-[22px] border border-[#eee9e1] bg-white shadow-[0_8px_24px_-22px_rgba(47,39,30,0.3)] transition-shadow hover:shadow-[0_18px_38px_-26px_rgba(47,39,30,0.28)]"
                  >

                    <div className="p-4 sm:p-5">
                      <div className="flex items-start gap-3.5 sm:gap-4">
                        <div className="size-[60px] shrink-0 overflow-hidden rounded-[15px] bg-[#f7f5ef] sm:size-[72px]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={resolveRestaurantImageUrl(order.image)} alt={order.restaurant} loading="lazy" decoding="async" className="size-full object-cover object-center" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h2 className="truncate text-base font-semibold tracking-[-0.03em] sm:text-lg">
                                {order.restaurant}
                              </h2>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold sm:text-[10px] ${statusStyles[order.status]}`}
                            >
                              Delivery: {order.status}
                            </span>
                          </div>
                          <p className="mt-2 text-[10px] text-[#a1988c] sm:text-[11px]">
                            {order.placedAt} <span aria-hidden="true">·</span> Order {order._id}
                          </p>
                          <p className="mt-1 text-[10px] text-[#81786d] sm:text-[11px]">
                            {deliveryStatusMessage(order.status)}
                          </p>
                        </div>
                      </div>

                      <ul className="mt-4 space-y-2 border-t border-[#f1eee8] pt-3.5">
                        {order.items.map((item) => (
                          <li
                            key={item.name}
                            className="flex items-center justify-between gap-3 text-xs"
                          >
                            <span className="min-w-0 truncate text-[#625b51]">
                              <span className="mr-2 text-[#a1988c]">{item.quantity}×</span>
                              {item.name}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#f1eee8] pt-3.5">
                        <p className="text-xs text-[#81786d]">
                          Total{" "}
                          <span className="ml-1 font-bold text-[#29251f]">
                            {formatCurrency(order.total)}
                          </span>
                        </p>
                        <Link
                          href={`/orderdetails/${encodeURIComponent(order._id)}`}
                          className="inline-flex min-h-9 items-center justify-center gap-2 rounded-full border border-[#eae5dc] px-3.5 text-[10px] font-semibold text-[#514a40] transition-colors hover:border-[#df6044]/40 hover:text-[#df6044] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] sm:text-[11px]"
                        >
                          View order
                          <span aria-hidden="true">→</span>
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="flex min-h-[300px] flex-col items-center justify-center rounded-[22px] border border-dashed border-[#e6e1d8] bg-white px-5 py-12 text-center">
                <span
                  aria-hidden="true"
                  className="flex size-14 items-center justify-center rounded-full bg-[#f7f5ef] text-2xl text-[#a69a89]"
                >
                  ✦
                </span>
                <h2 className="mt-4 text-lg font-semibold tracking-[-0.03em]">
                  Nothing on this list just yet
                </h2>
                <p className="mt-2 max-w-sm text-xs leading-5 text-[#81786d] sm:text-sm">
                  Find a neighborhood favorite and we&apos;ll keep your order
                  details together here.
                </p>
                <Link
                  href="/home#restaurants"
                  className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#df6044] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#cc5037] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044]"
                >
                  Explore restaurants
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            )}
          </section>

        </section>
      </main>
      <Footer />
    </>
  );
}
