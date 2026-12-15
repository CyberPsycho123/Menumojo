"use client";

import { useCallback, useEffect, useState, type JSX } from "react";
import DashboardShell from "../components/DashboardShell";
import { backendConfig } from "../config/connection";

type OrderStatus = "Preparing" | "On the way" | "Delivered" | "Cancelled";
type RestaurantOrder = {
  _id: string;
  restaurant: string;
  username: string;
  phonenumber: string;
  image: string;
  placedAt: string;
  status: OrderStatus;
  items: Array<{ name: string; quantity: number; unitPrice: number }>;
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  tax: number;
  total: number;
  paymentMethod: string;
  deliveryAddress: string;
  deliveryPersonId: string | null;
};
type DeliveryPerson = { _id: string; username: string; phone: string; email: string; availability: "busy" | "free" };
type OrdersResponse = { success?: boolean; message?: string; restaurant?: string | null; orders?: RestaurantOrder[]; deliveryPeople?: DeliveryPerson[] };
type ApprovalResponse = { success?: boolean; message?: string; order?: { _id: string; status: OrderStatus } };
type AssignmentResponse = { success?: boolean; message?: string; order?: { _id: string; deliveryPersonId: string | null } };
type Filter = "All orders" | OrderStatus;

const filters: Filter[] = ["All orders", "Preparing", "On the way", "Delivered", "Cancelled"];
const statusStyles: Record<OrderStatus, string> = {
  Preparing: "bg-[#fff2dc] text-[#986a2d]",
  "On the way": "bg-[#eaf2e9] text-[#47714e]",
  Delivered: "bg-[#edf1f5] text-[#546b7c]",
  Cancelled: "bg-[#fff0ed] text-[#ae5849]",
};
const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(value);

export default function OrdersPage(): JSX.Element {
  const [filter, setFilter] = useState<Filter>("All orders");
  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [deliveryPeople, setDeliveryPeople] = useState<DeliveryPerson[]>([]);
  const [restaurantName, setRestaurantName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [approvingOrderId, setApprovingOrderId] = useState<string | null>(null);
  const [assigningOrderId, setAssigningOrderId] = useState<string | null>(null);
  const [assignmentPanelOrderId, setAssignmentPanelOrderId] = useState<string | null>(null);

  const loadOrders = useCallback(async (signal?: AbortSignal): Promise<void> => {
    if (!backendConfig.server) {
      setError("Restaurant service is not configured. Set NEXT_PUBLIC_SERVER_URL and restart the app.");
      setIsLoading(false);
      return;
    }
    try {
      const response = await fetch(`${backendConfig.server}/restaurant/orders`, { credentials: "include", signal });
      if (response.status === 401) {
        window.location.replace("/login");
        return;
      }
      const data = await response.json() as OrdersResponse;
      if (!response.ok || !data.success || !Array.isArray(data.orders)) {
        throw new Error(data.message ?? "Unable to load restaurant orders.");
      }
      setOrders(data.orders);
      setDeliveryPeople(data.deliveryPeople ?? []);
      setRestaurantName(data.restaurant ?? "");
      setError("");
    } catch (loadError) {
      if (!(loadError instanceof DOMException && loadError.name === "AbortError")) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load restaurant orders.");
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, []);

  const approveOrder = async (orderId: string): Promise<void> => {
    if (!backendConfig.server || approvingOrderId) return;
    setApprovingOrderId(orderId);
    setActionError("");
    try {
      const response = await fetch(`${backendConfig.server}/restaurant/orders/${encodeURIComponent(orderId)}/approve`, {
        method: "PATCH",
        credentials: "include",
      });
      if (response.status === 401) {
        window.location.replace("/login");
        return;
      }
      const data = await response.json() as ApprovalResponse;
      if (!response.ok || !data.success || !data.order) {
        throw new Error(data.message ?? "Unable to approve this order.");
      }
      setOrders((current) => current.map((order) => order._id === orderId
        ? { ...order, status: data.order!.status }
        : order));
    } catch (approveError) {
      setActionError(approveError instanceof Error ? approveError.message : "Unable to approve this order.");
    } finally {
      setApprovingOrderId(null);
    }
  };

  const handleApproveClick = (order: RestaurantOrder): void => {
    setActionError("");
    if (!order.deliveryPersonId) {
      setAssignmentPanelOrderId((current) => current === order._id ? null : order._id);
      return;
    }
    setAssignmentPanelOrderId(null);
    void approveOrder(order._id);
  };

  const assignDeliveryPerson = async (orderId: string, personId: string): Promise<void> => {
    if (!backendConfig.server || assigningOrderId) return;
    setAssigningOrderId(orderId);
    setActionError("");
    try {
      const response = await fetch(`${backendConfig.server}/restaurant/orders/${encodeURIComponent(orderId)}/delivery-person`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deliveryPersonId: personId }),
      });
      if (response.status === 401) {
        window.location.replace("/login");
        return;
      }
      const data = await response.json() as AssignmentResponse;
      if (!response.ok || !data.success || !data.order) {
        throw new Error(data.message ?? "Unable to assign this delivery person.");
      }
      setOrders((current) => current.map((order) => order._id === orderId
        ? { ...order, deliveryPersonId: data.order!.deliveryPersonId }
        : order));
      setDeliveryPeople((current) => current.map((person) => {
        const hasOtherActiveOrder = orders.some((order) =>
          order._id !== orderId &&
          order.deliveryPersonId === person._id &&
          (order.status === "Preparing" || order.status === "On the way"),
        );
        return { ...person, availability: person._id === personId || hasOtherActiveOrder ? "busy" : "free" };
      }));
      setAssignmentPanelOrderId(null);
    } catch (assignmentError) {
      setActionError(assignmentError instanceof Error ? assignmentError.message : "Unable to assign this delivery person.");
    } finally {
      setAssigningOrderId(null);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    const initialLoad = window.setTimeout(() => void loadOrders(controller.signal), 0);
    const interval = window.setInterval(() => {
      void loadOrders();
    }, 20_000);
    return () => {
      controller.abort();
      window.clearTimeout(initialLoad);
      window.clearInterval(interval);
    };
  }, [loadOrders]);

  const visibleOrders = orders.filter((order) => filter === "All orders" || order.status === filter);
  const counts = orders.reduce<Record<Filter, number>>((result, order) => {
    result["All orders"] += 1;
    result[order.status] += 1;
    return result;
  }, { "All orders": 0, Preparing: 0, "On the way": 0, Delivered: 0, Cancelled: 0 });
  const activeOrders = counts.Preparing + counts["On the way"];

  return <DashboardShell active="Orders">
    <main className="mx-auto max-w-[1500px] px-4 pb-28 pt-7 sm:px-7 sm:pt-9 lg:px-10 lg:pb-14">
      <header className="relative isolate overflow-hidden rounded-[28px] bg-[#294632] px-6 py-7 text-white shadow-[0_24px_60px_-38px_rgba(28,56,36,.6)] sm:px-9 sm:py-9">
        <div aria-hidden="true" className="absolute -right-12 -top-28 -z-10 size-80 rounded-full border-[1px] border-white/10" />
        <div aria-hidden="true" className="absolute -right-2 -top-16 -z-10 size-60 rounded-full border-[1px] border-white/10" />
        <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c4d3b8]">Restaurant workspace <span className="px-1 text-white/40">/</span> Order desk</p>
        <div className="mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-[clamp(2rem,5vw,3.2rem)] font-semibold leading-none tracking-[-.065em]">Your orders<span className="text-[#d5bb82]">.</span></h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/70">A clear view of every order placed with {restaurantName || "your restaurant"}.</p>
          </div>
          <div className="flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-[11px] font-medium text-white/85"><span className="size-2 animate-pulse rounded-full bg-[#c2d99f]" /> Updates every 20 seconds</div>
        </div>
      </header>

      <section aria-label="Order overview" className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#e7ece5] bg-white p-4"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-[#8d998f]">All orders</p><p className="mt-2 text-2xl font-semibold tracking-[-.05em]">{counts["All orders"]}</p><p className="mt-1 text-[10px] text-[#8d998f]">From your customers</p></div>
        <div className="rounded-2xl border border-[#e7ece5] bg-white p-4"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-[#8d998f]">In progress</p><p className="mt-2 text-2xl font-semibold tracking-[-.05em]">{activeOrders}</p><p className="mt-1 text-[10px] text-[#8d998f]">Preparing or on the way</p></div>
        <div className="rounded-2xl border border-[#e7ece5] bg-white p-4"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-[#8d998f]">Completed</p><p className="mt-2 text-2xl font-semibold tracking-[-.05em]">{counts.Delivered}</p><p className="mt-1 text-[10px] text-[#8d998f]">Delivered orders</p></div>
      </section>

      <section aria-label="Orders" className="mt-5 overflow-hidden rounded-[24px] border border-[#e7ece5] bg-white">
        <div className="flex flex-col justify-between gap-4 border-b border-[#edf0eb] px-5 py-5 sm:flex-row sm:items-center sm:px-7">
          <div><p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#8b988d]">Kitchen and delivery</p><h2 className="mt-1 text-lg font-semibold tracking-[-.035em]">Order queue <span className="ml-1 text-sm font-medium text-[#98a39a]">{visibleOrders.length}</span></h2></div>
          <div role="group" aria-label="Filter orders" className="flex gap-1 overflow-x-auto rounded-xl bg-[#f4f6f2] p-1">
            {filters.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)} className={`shrink-0 rounded-lg px-3 py-2 text-[10px] font-semibold transition ${filter === item ? "bg-white text-[#385943] shadow-sm" : "text-[#879288] hover:text-[#385943]"}`}>{item}<span className="ml-1.5 opacity-60">{counts[item]}</span></button>)}
          </div>
        </div>

        {error || actionError ? <p role="alert" className="mx-5 mt-5 rounded-xl border border-[#f0d4ce] bg-[#fff5f2] px-4 py-3 text-xs text-[#a34e43] sm:mx-7">{actionError || error}</p> : null}
        {isLoading ? <div aria-label="Loading orders" className="grid gap-3 p-5 sm:grid-cols-2 sm:p-7"><div className="h-52 animate-pulse rounded-2xl bg-[#f4f6f2]"/><div className="h-52 animate-pulse rounded-2xl bg-[#f4f6f2]"/></div> : visibleOrders.length ? (
          <div aria-live="polite" className="grid gap-3 p-4 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
            {visibleOrders.map((order) => <article key={order._id} className="overflow-hidden rounded-2xl border border-[#e9ede7] bg-white transition hover:border-[#ced9cb] hover:shadow-[0_12px_30px_-24px_rgba(35,67,43,.4)]">
              <div className="flex items-start justify-between gap-3 border-b border-[#eff2ed] px-4 py-4">
                <div className="min-w-0"><p className="font-mono text-[10px] font-semibold text-[#849187]">#{order._id.slice(-8).toUpperCase()}</p><p className="mt-1 text-[10px] text-[#9aa49b]">{new Date(order.placedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}</p></div>
                <div className="shrink-0 text-right"><p className="mb-1 text-[8px] font-bold uppercase tracking-[.12em] text-[#9aa49b]">Delivery status</p><span className={`inline-flex rounded-full px-2.5 py-1.5 text-[9px] font-bold ${statusStyles[order.status]}`}>{order.status}</span></div>
              </div>
              <div className="px-4 py-4">
                <p className="text-[9px] font-bold uppercase tracking-[.15em] text-[#89958b]">Items ordered</p>
                <ul className="mt-2 space-y-2">{order.items.map((item, index) => <li key={`${item.name}-${index}`} className="flex justify-between gap-3 text-xs"><span className="min-w-0 font-medium text-[#3c473e]"><span className="mr-2 inline-flex size-5 items-center justify-center rounded-md bg-[#f1f5ef] text-[9px] text-[#54745a]">{item.quantity}×</span>{item.name}</span><span className="shrink-0 text-[#78857b]">{money(item.unitPrice * item.quantity)}</span></li>)}</ul>
                <div className="mt-4 flex items-end justify-between border-t border-dashed border-[#e8ece6] pt-3"><div><p className="text-[9px] font-bold uppercase tracking-[.12em] text-[#9aa49b]">Order total</p><p className="mt-1 text-[10px] text-[#89958b]">{order.paymentMethod}</p></div><p className="text-lg font-semibold tracking-[-.04em] text-[#2e4935]">{money(order.total)}</p></div>
                <div className="mt-4 rounded-xl bg-[#f7f8f5] p-3"><p className="text-[9px] font-bold uppercase tracking-[.13em] text-[#89958b]">Delivery address</p><p className="mt-1.5 text-[11px] leading-5 text-[#58645a]">{order.deliveryAddress}</p></div>
                <div className="mt-3 grid grid-cols-2 gap-2"><div className="rounded-xl bg-[#f7f8f5] p-3"><p className="text-[9px] font-bold uppercase tracking-[.13em] text-[#89958b]">Customer</p><p className="mt-1.5 truncate text-[11px] font-medium text-[#58645a]">{order.username}</p></div><div className="rounded-xl bg-[#f7f8f5] p-3"><p className="text-[9px] font-bold uppercase tracking-[.13em] text-[#89958b]">Phone</p><a href={`tel:${order.phonenumber}`} className="mt-1.5 block truncate text-[11px] font-medium text-[#42674a] hover:underline">{order.phonenumber}</a></div></div>
                {order.status === "Preparing" ? <div className="mt-3">
                  <button type="button" onClick={() => handleApproveClick(order)} disabled={approvingOrderId !== null || assigningOrderId !== null} className="min-h-10 w-full rounded-xl bg-[#385943] px-4 text-xs font-semibold text-white transition hover:bg-[#294632] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#385943] disabled:cursor-wait disabled:opacity-60">{approvingOrderId === order._id ? "Approving…" : "Approve · set On the way"}</button>
                  {order.deliveryPersonId ? <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-[#f2f6f0] px-3 py-2"><p className="truncate text-[10px] text-[#5e7061]">Assigned to <span className="font-semibold text-[#385943]">{deliveryPeople.find((person) => person._id === order.deliveryPersonId)?.username ?? "delivery person"}</span></p><button type="button" onClick={() => setAssignmentPanelOrderId((current) => current === order._id ? null : order._id)} className="shrink-0 text-[9px] font-semibold text-[#54745a] hover:underline">Change</button></div> : <p className="mt-1.5 text-center text-[9px] text-[#89958b]">Choose a free delivery person before changing this order to On the way.</p>}
                  {assignmentPanelOrderId === order._id ? <div className="mt-3 rounded-xl border border-[#e5ebe3] bg-[#fbfcfa] p-3">
                    <div className="mb-2 flex items-center justify-between gap-2"><p className="text-[9px] font-bold uppercase tracking-[.12em] text-[#7e8b80]">Delivery person availability</p><button type="button" onClick={() => setAssignmentPanelOrderId(null)} aria-label="Close delivery person list" className="text-base leading-none text-[#8b988d] hover:text-[#405744]">×</button></div>
                    {deliveryPeople.length ? <ul className="space-y-2">{deliveryPeople.map((person) => {
                      const assignedToThisOrder = person._id === order.deliveryPersonId;
                      const busyOnAnotherOrder = person.availability === "busy" && !assignedToThisOrder;
                      return <li key={person._id} className="flex items-center gap-2 rounded-lg bg-white p-2.5">
                        <span className={`size-2 shrink-0 rounded-full ${busyOnAnotherOrder ? "bg-[#d99a56]" : "bg-[#6d9d72]"}`} />
                        <div className="min-w-0 flex-1"><p className="truncate text-[10px] font-semibold text-[#435247]">{person.username}</p><p className="truncate text-[9px] text-[#929d93]">{person.phone} · {person.email}</p></div>
                        {assignedToThisOrder ? <span className="shrink-0 rounded-full bg-[#eaf2e9] px-2 py-1 text-[8px] font-bold text-[#47714e]">Assigned here</span> : busyOnAnotherOrder ? <button type="button" disabled className="shrink-0 rounded-lg bg-[#f4f2ee] px-2.5 py-1.5 text-[8px] font-semibold text-[#9a8c78]">Busy</button> : <button type="button" onClick={() => void assignDeliveryPerson(order._id, person._id)} disabled={assigningOrderId !== null} className="shrink-0 rounded-lg bg-[#385943] px-2.5 py-1.5 text-[8px] font-semibold text-white hover:bg-[#294632] disabled:opacity-50">{assigningOrderId === order._id ? "Assigning…" : "Free · assign"}</button>}
                      </li>;
                    })}</ul> : <p className="rounded-lg bg-white px-3 py-3 text-[10px] leading-5 text-[#8b968c]">Add delivery people in the <a href="/delivary" className="font-semibold text-[#42674a] underline">Delivery dashboard</a> first.</p>}
                  </div> : null}
                </div> : null}
              </div>
            </article>)}
          </div>
        ) : <div className="px-5 py-16 text-center sm:py-20"><span aria-hidden="true" className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#f0f4ed] text-xl text-[#54745a]">▤</span><h3 className="mt-4 text-base font-semibold tracking-[-.03em]">{orders.length ? "No orders in this view" : "Your order queue is clear"}</h3><p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-[#89958b]">{orders.length ? "Try another status filter to find the orders you’re looking for." : "New customer orders for your restaurant will show up here."}</p></div>}
      </section>
    </main>
  </DashboardShell>;
}
