"use client";

import Link from "next/link";
import { useEffect, useState, type JSX } from "react";
import { useRouter } from "next/navigation";
import Footer from "./Footer";
import Navbar from "./Navbar";
import { type Order, type OrderStatus } from "../data/orders";
import { saveOrderStatus } from "../hooks/useOrderStatuses";
import { formatCurrency, resolveRestaurantImageUrl } from "../data/restaurants";
import { backendConfig } from "../config/connection";

type OrderDetailsResponse = {
  success?: boolean;
  message?: string;
  order?: Order;
};

type CancelOrderResponse = {
  success?: boolean;
  message?: string;
  order?: { status: OrderStatus };
};

type OrderDetailsProps = {
  orderId: string;
};

const statusStyles: Record<OrderStatus, string> = {
  Preparing: "bg-[#fff1dc] text-[#9b6829]",
  "On the way": "bg-[#eaf1e4] text-[#4f7847]",
  Delivered: "bg-[#eaf1e4] text-[#4f7847]",
  Cancelled: "bg-[#fbe9e5] text-[#b74e3d]",
};

function isCancellable(status: OrderStatus): boolean {
  return status === "Preparing";
}

export default function OrderDetails({ orderId }: OrderDetailsProps): JSX.Element {
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [detailError, setDetailError] = useState("");
  const [selectedImageSrc, setSelectedImageSrc] = useState<string | null>(null);
  const [isConfirmingCancellation, setIsConfirmingCancellation] =
    useState<boolean>(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState<string>("");
  const status = order?.status ?? null;

  useEffect(() => {
    const controller = new AbortController();
    async function loadOrder(): Promise<void> {
      if (!backendConfig.server) {
        setDetailError("The order service is not configured.");
        setIsLoading(false);
        return;
      }
      try {
        const response = await fetch(backendConfig.server + "/order/" + encodeURIComponent(orderId), {
          credentials: "include",
          signal: controller.signal,
        });
        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        const data: OrderDetailsResponse = await response.json();
        if (!response.ok || !data.success || !data.order) {
          throw new Error(data.message ?? "Unable to load this order.");
        }
        setOrder({ ...data.order, _id: String(data.order._id) });
        setDetailError("");
      } catch (loadError) {
        if (!(loadError instanceof DOMException && loadError.name === "AbortError")) {
          setDetailError(loadError instanceof Error ? loadError.message : "Unable to load this order.");
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }
    void loadOrder();
    return () => controller.abort();
  }, [orderId, router]);
  const galleryImages = order
    ? [{ src: resolveRestaurantImageUrl(order.image), alt: `${order.restaurant} order` }]
    : [];
  const selectedImage =
    galleryImages.find((image) => image.src === selectedImageSrc) ??
    galleryImages[0];

  const cancelOrder = async (): Promise<void> => {
    if (!order || !status || !isCancellable(status)) return;
    if (!backendConfig.server || isCancelling) {
      setError("The order service is not available. Please try again.");
      return;
    }
    setIsCancelling(true);
    setError("");
    try {
      const response = await fetch(backendConfig.server + "/order/" + encodeURIComponent(order._id) + "/cancel", {
        method: "PATCH",
        credentials: "include",
      });
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      const data: CancelOrderResponse = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? "This order could not be cancelled.");
      }
      const cancelledStatus = data.order?.status ?? "Cancelled";
      setOrder((current) => current ? { ...current, status: cancelledStatus } : current);
      saveOrderStatus(order._id, cancelledStatus);
      setIsConfirmingCancellation(false);
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : "This order could not be cancelled.");
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="relative min-h-screen overflow-hidden bg-[#fffdf9] text-[#29251f]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-36 top-12 size-80 rounded-full bg-[#f1c8a9]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-40 top-[28rem] size-96 rounded-full bg-[#e6eadb]/45 blur-3xl"
        />
        <section className="relative mx-auto max-w-7xl px-4 pb-14 pt-5 sm:px-6 sm:pb-20 sm:pt-8 lg:px-8">
          <Link
            href="/orders"
            className="inline-flex min-h-9 items-center gap-2 rounded-full px-1 py-2 text-xs font-semibold text-[#766c60] transition-colors hover:text-[#df6044] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044]"
          >
            <span aria-hidden="true">←</span>
            Your orders
          </Link>

          {isLoading ? (
            <div aria-hidden="true" className="mt-8 h-72 animate-pulse rounded-[24px] border border-[#eee9e1] bg-white" />
          ) : !order ? (
            <div className="mt-8 rounded-[24px] border border-[#eee9e1] bg-white px-5 py-14 text-center shadow-[0_16px_50px_-36px_rgba(47,39,30,0.3)]">
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#fff0e9] text-xl text-[#df6044]">
                ✦
              </span>
              <h1 className="mt-4 text-2xl font-semibold tracking-[-0.05em]">
                Order not found
              </h1>
              <p className="mt-2 text-sm leading-6 text-[#81786d]">
                {detailError || "This order may no longer be available."}
              </p>
            </div>
          ) : (
            <>
              <header className="mb-7 mt-5 flex flex-col gap-5 border-b border-[#eee9e1] pb-7 sm:mb-8 sm:flex-row sm:items-end sm:justify-between sm:pb-8">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.17em] text-[#df6044]">
                    A LITTLE SOMETHING TO LOOK FORWARD TO
                  </p>
                  <h1 className="mt-2 text-[clamp(2.2rem,6vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.07em]">
                    Order{" "}
                    <span className="font-serif font-medium italic text-[#df6044]">
                      details.
                    </span>
                  </h1>
                  <p className="mt-3 text-xs text-[#81786d] sm:text-sm">
                    {order.restaurant} <span aria-hidden="true">·</span>{" "}
                    {new Date(order.placedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}
                  </p>
                </div>
                <div className="flex items-center gap-2 self-start rounded-full border border-[#eee9e1] bg-white px-3.5 py-2 text-[10px] font-semibold text-[#625b51] shadow-sm sm:self-auto">
                  <span className="text-[#a1988c]">ORDER</span>
                  <span className="font-mono text-[#29251f]">{order._id}</span>
                </div>
              </header>

              <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-7">
                <section className="overflow-hidden rounded-[24px] border border-[#eee9e1] bg-white shadow-[0_14px_38px_-30px_rgba(47,39,30,0.32)]">
                  <div className="px-4 pt-4 sm:px-6 sm:pt-6">
                    <div className="relative mx-auto aspect-[4/3] w-full max-w-[560px] overflow-hidden rounded-[18px] bg-[#f7f5ef]">
                      {selectedImage ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={selectedImage.src}
                            alt={selectedImage.alt}
                            loading="lazy"
                          />
                        </>
                      ) : null}

                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/5"
                      />
                      <span
                        className={`absolute right-3 top-3 rounded-full px-3 py-1.5 text-[10px] font-bold shadow-sm sm:right-4 sm:top-4 ${status ? statusStyles[status] : "bg-white text-[#625b51]"
                          }`}
                      >
                        {status ?? ""}
                      </span>
                      <div className="absolute inset-x-4 bottom-4 text-white sm:inset-x-5 sm:bottom-5">
                        <p className="text-[9px] font-bold tracking-[0.16em] text-white/75">
                          {order.restaurant.toUpperCase()} · FOOD GALLERY
                        </p>
                        <h2 className="mt-1 text-lg font-semibold tracking-[-0.04em] sm:text-2xl">
                          {order.items[0]?.name ?? order.restaurant}
                        </h2>
                      </div>
                    </div>
                    {galleryImages.length > 1 ? (
                      <div
                        role="group"
                        aria-label={`${order.items[0]?.name ?? order.restaurant} photos`}
                        className="mx-auto mt-3 flex max-w-[560px] gap-2 overflow-x-auto pb-1"
                      >
                        {galleryImages.map((image, index) => (
                          <button
                            key={image.src}
                            type="button"
                            aria-label={`Show photo ${index + 1}: ${image.alt}`}
                            aria-pressed={
                              (selectedImage?.src ?? galleryImages[0]?.src) ===
                              image.src
                            }
                            onClick={() => setSelectedImageSrc(image.src)}
                            className={`relative size-14 shrink-0 overflow-hidden rounded-lg border-2 bg-[#f7f5ef] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] sm:size-16 ${(selectedImage?.src ?? galleryImages[0]?.src) ===
                                image.src
                                ? "border-[#df6044]"
                                : "border-transparent hover:border-[#df6044]/40"
                              }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={image.src} alt={image.alt} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover object-center" />
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="p-4 sm:p-6">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl bg-[#f7f5ef] p-4">
                        <p className="text-[9px] font-bold tracking-[0.13em] text-[#968d82]">
                          PAYMENT METHOD
                        </p>
                        <p className="mt-1.5 text-xs font-semibold text-[#514a40]">
                          {order.paymentMethod}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-[#f7f5ef] p-4">
                        <p className="text-[9px] font-bold tracking-[0.13em] text-[#968d82]">
                          DELIVERY STATUS
                        </p>
                        <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${status ? statusStyles[status] : "bg-white text-[#625b51]"}`}>
                          {status ?? ""}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#eee9e1] p-4">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#eaf1e4] text-sm text-[#54734c]">
                        ⌖
                      </span>
                      <div>
                        <p className="text-[9px] font-bold tracking-[0.13em] text-[#968d82]">
                          DELIVERING TO
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#514a40]">
                          {order.deliveryAddress}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                <aside className="rounded-[24px] border border-[#eae5dc] bg-white p-5 shadow-[0_14px_38px_-30px_rgba(47,39,30,0.32)] sm:p-6 lg:sticky lg:top-28">
                  <p className="text-[9px] font-bold tracking-[0.16em] text-[#df6044]">
                    THE TOTAL, NICE AND CLEAR
                  </p>
                  <h2 className="mt-1 text-xl font-semibold tracking-[-0.04em]">
                    Price details
                  </h2>
                  <dl className="mt-4 space-y-3 border-b border-[#f1eee8] pb-4 text-xs">
                    <div className="flex justify-between gap-3 text-[#81786d]">
                      <dt>Item subtotal</dt>
                      <dd>{formatCurrency(order.subtotal)}</dd>
                    </div>
                    <div className="flex justify-between gap-3 text-[#81786d]">
                      <dt>Delivery fee</dt>
                      <dd>
                        {order.deliveryFee === 0
                          ? "FREE"
                          : formatCurrency(order.deliveryFee)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3 text-[#81786d]">
                      <dt>Platform fee</dt>
                      <dd>{formatCurrency(order.platformFee)}</dd>
                    </div>
                    <div className="flex justify-between gap-3 text-[#81786d]">
                      <dt>Taxes</dt>
                      <dd>{formatCurrency(order.tax)}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex items-end justify-between gap-3 rounded-2xl bg-[#f7f5ef] p-4">
                    <div>
                      <p className="text-[9px] font-bold tracking-[0.12em] text-[#968d82]">
                        ORDER TOTAL
                      </p>
                      <p className="mt-1 text-[10px] text-[#81786d]">
                        {order.paymentMethod}
                      </p>
                    </div>
                    <span className="text-xl font-bold tracking-[-0.04em] text-[#29251f]">
                      {formatCurrency(order.total)}
                    </span>
                  </div>

                  {error ? (
                    <p role="status" className="mt-4 text-xs text-[#b74e3d]">
                      {error}
                    </p>
                  ) : null}

                  {status && isCancellable(status) ? (
                    isConfirmingCancellation ? (
                      <div className="mt-5 rounded-2xl border border-[#f2d8d1] bg-[#fff4f0] p-4">
                        <p className="text-xs font-semibold text-[#514a40]">
                          Cancel this order?
                        </p>
                        <p className="mt-1 text-[11px] leading-4 text-[#81786d]">
                          This will mark the order as cancelled.
                        </p>
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => void cancelOrder()}
                            disabled={isCancelling}
                            className="min-h-10 flex-1 rounded-full bg-[#b74e3d] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#a43e30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b74e3d]"
                          >
                            {isCancelling ? "Cancelling…" : "Confirm cancel"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsConfirmingCancellation(false)}
                            className="min-h-10 rounded-full border border-[#eae5dc] px-3 text-xs font-semibold text-[#514a40] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044]"
                          >
                            Keep order
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsConfirmingCancellation(true)}
                        className="mt-5 min-h-11 w-full rounded-full border border-[#e7c7c0] px-4 text-xs font-semibold text-[#b74e3d] transition-colors hover:bg-[#fff4f0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b74e3d]"
                      >
                        Cancel order
                      </button>
                    )
                  ) : (
                    <p className="mt-5 rounded-2xl bg-[#f7f5ef] px-3 py-3 text-center text-[11px] leading-4 text-[#81786d]">
                      {status === "Cancelled"
                        ? "This order has been cancelled."
                        : status === "Delivered"
                          ? "Delivered orders can no longer be cancelled."
                          : ""}
                    </p>
                  )}
                </aside>
              </div>
            </>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
