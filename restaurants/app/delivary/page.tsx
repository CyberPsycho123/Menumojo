"use client";

import { useCallback, useEffect, useState, type FormEvent, type JSX } from "react";
import Link from "next/link";
import DashboardShell from "../components/DashboardShell";
import { backendConfig } from "../config/connection";

type DeliveryPerson = { _id: string; username: string; phone: string; email: string };
type OrderStatus = "Preparing" | "On the way" | "Delivered" | "Cancelled";
type DeliveryOrder = {
  _id: string;
  placedAt: string;
  status: OrderStatus;
  items: Array<{ name: string; quantity: number }>;
  total: number;
  deliveryAddress: string;
  deliveryPersonId: string | null;
  deliveryPersonName: string | null;
};
type DashboardResponse = {
  success?: boolean;
  message?: string;
  people?: DeliveryPerson[];
  orders?: DeliveryOrder[];
  person?: DeliveryPerson;
  order?: { _id: string; deliveryPersonId: string | null };
};
type PersonDraft = { username: string; phone: string; email: string };

const emptyDraft: PersonDraft = { username: "", phone: "", email: "" };
const activeStatus: Record<OrderStatus, string> = {
  Preparing: "bg-[#fff2dc] text-[#986a2d]",
  "On the way": "bg-[#eaf2e9] text-[#47714e]",
  Delivered: "bg-[#edf1f5] text-[#546b7c]",
  Cancelled: "bg-[#fff0ed] text-[#ae5849]",
};
const phonePattern = "[6-9][0-9]{9}";

export default function DeliveryPage(): JSX.Element {
  const [people, setPeople] = useState<DeliveryPerson[]>([]);
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<DeliveryPerson | null>(null);
  const [draft, setDraft] = useState<PersonDraft>(emptyDraft);
  const [savingPerson, setSavingPerson] = useState(false);
  const [deletingPersonId, setDeletingPersonId] = useState<string | null>(null);

  const loadDashboard = useCallback(async (signal?: AbortSignal): Promise<void> => {
    if (!backendConfig.server) {
      setError("Restaurant service is not configured. Set NEXT_PUBLIC_SERVER_URL and restart the app.");
      setIsLoading(false);
      return;
    }
    try {
      const response = await fetch(`${backendConfig.server}/restaurant/delivery`, {
        credentials: "include",
        signal,
      });
      if (response.status === 401) {
        window.location.replace("/login");
        return;
      }
      const data: DashboardResponse = await response.json();
      if (!response.ok || !data.success || !Array.isArray(data.people) || !Array.isArray(data.orders)) {
        throw new Error(data.message ?? "Unable to load delivery information.");
      }
      setPeople(data.people);
      setOrders(data.orders);
      setError("");
    } catch (loadError) {
      if (!(loadError instanceof DOMException && loadError.name === "AbortError")) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load delivery information.");
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard]);

  function openNewPerson(): void {
    setEditingPerson(null);
    setDraft(emptyDraft);
    setActionError("");
    setIsFormOpen(true);
  }

  function openEditPerson(person: DeliveryPerson): void {
    setEditingPerson(person);
    setDraft({ username: person.username, phone: person.phone, email: person.email });
    setActionError("");
    setIsFormOpen(true);
  }

  async function savePerson(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!backendConfig.server || savingPerson) return;
    setSavingPerson(true);
    setActionError("");
    try {
      const response = await fetch(
        `${backendConfig.server}/restaurant/delivery/people${editingPerson ? `/${encodeURIComponent(editingPerson._id)}` : ""}`,
        {
          method: editingPerson ? "PATCH" : "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: draft.username.trim(),
            phone: draft.phone.trim(),
            email: draft.email.trim(),
          }),
        },
      );
      if (response.status === 401) {
        window.location.replace("/login");
        return;
      }
      const data: DashboardResponse = await response.json();
      if (!response.ok || !data.success || !data.person) {
        throw new Error(data.message ?? "Unable to save this delivery person.");
      }
      setPeople((current) => editingPerson
        ? current.map((person) => person._id === data.person!._id ? data.person! : person)
        : [...current, data.person!]);
      setIsFormOpen(false);
      setDraft(emptyDraft);
      setEditingPerson(null);
    } catch (saveError) {
      setActionError(saveError instanceof Error ? saveError.message : "Unable to save this delivery person.");
    } finally {
      setSavingPerson(false);
    }
  }

  async function deletePerson(person: DeliveryPerson): Promise<void> {
    if (!backendConfig.server || deletingPersonId) return;
    if (!window.confirm(`Remove ${person.username} from your delivery team? Active assigned orders will return to Preparing and become unassigned.`)) return;
    setDeletingPersonId(person._id);
    setActionError("");
    try {
      const response = await fetch(`${backendConfig.server}/restaurant/delivery/people/${encodeURIComponent(person._id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (response.status === 401) {
        window.location.replace("/login");
        return;
      }
      const data: DashboardResponse = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message ?? "Unable to remove this person.");
      setPeople((current) => current.filter((entry) => entry._id !== person._id));
      setOrders((current) => current.map((order) => order.deliveryPersonId === person._id
        ? { ...order, deliveryPersonId: null, status: order.status === "On the way" ? "Preparing" : order.status }
        : order));
    } catch (deleteError) {
      setActionError(deleteError instanceof Error ? deleteError.message : "Unable to remove this person.");
    } finally {
      setDeletingPersonId(null);
    }
  }

  const assignedCount = orders.filter((order) => order.deliveryPersonId).length;
  const unassignedCount = orders.length - assignedCount;
  const activeOrders = orders.filter((order) => order.status === "Preparing" || order.status === "On the way");

  return (
    <DashboardShell active="Delivery">
      <main className="mx-auto max-w-[1500px] px-4 pb-28 pt-7 sm:px-7 sm:pt-9 lg:px-10 lg:pb-14">
        <header className="relative isolate overflow-hidden rounded-[28px] bg-[#294632] px-6 py-7 text-white shadow-[0_24px_60px_-38px_rgba(28,56,36,.6)] sm:px-9 sm:py-9">
          <div aria-hidden="true" className="absolute -right-12 -top-28 -z-10 size-80 rounded-full border border-white/10" />
          <div aria-hidden="true" className="absolute -right-2 -top-16 -z-10 size-60 rounded-full border border-white/10" />
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c4d3b8]">Partner workspace <span className="px-1 text-white/40">/</span> Delivery operations</p>
              <h1 className="mt-3 text-[clamp(2rem,5vw,3.2rem)] font-semibold leading-none tracking-[-.065em]">Your delivery team<span className="text-[#d5bb82]">.</span></h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-white/70">Manage your delivery people and review who is assigned to each order.</p>
            </div>
            <button type="button" onClick={openNewPerson} className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-[#e4bd70] px-5 text-xs font-bold text-[#2c4231] shadow-lg shadow-black/10 transition hover:bg-[#f0cb80] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              <span className="text-lg leading-none">+</span> New person
            </button>
          </div>
        </header>

        <section aria-label="Delivery person dashboard" className="relative isolate mt-4 overflow-hidden rounded-[26px] border border-[#e3e9df] bg-gradient-to-r from-[#f0f5ed] via-white to-[#f5f0e5] p-5 shadow-[0_16px_45px_-36px_rgba(37,55,40,.45)] sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-7">
          <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-20 -z-10 size-56 rounded-full border border-[#dce6d8]" />
          <div aria-hidden="true" className="pointer-events-none absolute right-16 top-8 -z-10 size-20 rounded-full bg-[#e7efdf]/80 blur-xl" />
          <div className="flex min-w-0 items-start gap-4">
            <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-[17px] bg-[#294632] text-[#e4bd70] shadow-md shadow-[#294632]/15">
              <svg viewBox="0 0 24 24" fill="none" className="size-6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7h11v10H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/><path d="M6 10h5M6 13h3"/></svg>
            </span>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#78927b]">Delivery person workspace</p>
              <h2 className="mt-1 text-xl font-semibold tracking-[-.045em] text-[#293a2f] sm:text-2xl">Every stop, all in one place<span className="text-[#bc9a61]">.</span></h2>
              <p className="mt-1.5 max-w-xl text-[11px] leading-5 text-[#778379]">Open the delivery dashboard to view assigned orders, customer details, and delivery progress.</p>
            </div>
          </div>
          <a href={process.env.NEXT_PUBLIC_DELIVERY_DASHBOARD_URL} target="_blank" rel="noreferrer" className="group mt-5 inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-3 rounded-full bg-[#294632] px-5 text-[10px] font-bold text-white shadow-lg shadow-[#294632]/10 transition hover:-translate-y-0.5 hover:bg-[#385943] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#294632] sm:mt-0 sm:w-auto">
            Open delivery dashboard <span aria-hidden="true" className="flex size-6 items-center justify-center rounded-full bg-[#e4bd70] text-[#294632] transition-transform group-hover:translate-x-0.5">↗</span>
          </a>
        </section>

        <section aria-label="Delivery summary" className="mt-5 grid gap-3 sm:grid-cols-3">
          <article className="rounded-2xl border border-[#e7ece5] bg-white p-4"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-[#8d998f]">Delivery people</p><p className="mt-2 text-2xl font-semibold tracking-[-.05em]">{people.length}</p><p className="mt-1 text-[10px] text-[#8d998f]">Ready to take orders</p></article>
          <article className="rounded-2xl border border-[#e7ece5] bg-white p-4"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-[#8d998f]">Active orders</p><p className="mt-2 text-2xl font-semibold tracking-[-.05em]">{activeOrders.length}</p><p className="mt-1 text-[10px] text-[#8d998f]">Preparing or on the way</p></article>
          <article className="rounded-2xl border border-[#e7ece5] bg-white p-4"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-[#8d998f]">Need assignment</p><p className="mt-2 text-2xl font-semibold tracking-[-.05em]">{unassignedCount}</p><p className="mt-1 text-[10px] text-[#8d998f]">{assignedCount} orders already assigned</p></article>
        </section>

        {error || actionError ? <p role="alert" className="mt-5 rounded-xl border border-[#f0d4ce] bg-[#fff5f2] px-4 py-3 text-xs text-[#a34e43]">{actionError || error}</p> : null}

        <section aria-labelledby="people-heading" className="mt-8">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div><p className="text-[9px] font-bold uppercase tracking-[.17em] text-[#8b988d]">Team directory</p><h2 id="people-heading" className="mt-1 text-xl font-semibold tracking-[-.045em] text-[#293a2f]">Delivery people <span className="ml-1 text-sm font-medium text-[#98a39a]">{people.length}</span></h2></div>
            <button type="button" onClick={openNewPerson} className="min-h-10 rounded-xl border border-[#dce5da] bg-white px-4 text-[10px] font-semibold text-[#42674a] transition hover:bg-[#f1f6ef] sm:hidden">+ Add person</button>
          </div>
          {isLoading ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-40 animate-pulse rounded-2xl bg-white" />)}</div> : people.length ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {people.map((person) => <article key={person._id} className="rounded-[20px] border border-[#e7ece5] bg-white p-5 shadow-[0_10px_30px_-26px_rgba(37,55,40,.3)]">
                <div className="flex items-start gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#edf3ec] text-sm font-bold uppercase text-[#42674a]">{person.username.slice(0, 1)}</span>
                  <div className="min-w-0 flex-1"><h3 className="truncate text-sm font-semibold text-[#35453a]">{person.username}</h3><p className="mt-1 text-[10px] text-[#89958b]">{person.email}</p></div>
                  <span className="rounded-full bg-[#edf5eb] px-2.5 py-1 text-[8px] font-bold uppercase tracking-[.08em] text-[#4b7652]">Active</span>
                </div>
                <a href={`tel:${person.phone}`} className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-[#68776b] hover:text-[#385943]"><span className="text-[#8ba18c]">☎</span>{person.phone}</a>
                <div className="mt-4 flex gap-2 border-t border-[#eff2ed] pt-3">
                  <button type="button" onClick={() => openEditPerson(person)} className="min-h-9 flex-1 rounded-lg bg-[#f1f5ef] px-3 text-[10px] font-semibold text-[#42674a] transition hover:bg-[#e8f0e5]">Edit details</button>
                  <button type="button" onClick={() => void deletePerson(person)} disabled={deletingPersonId !== null} className="min-h-9 rounded-lg px-3 text-[10px] font-semibold text-[#a45a4d] transition hover:bg-[#fff2ef] disabled:opacity-50">{deletingPersonId === person._id ? "Removing…" : "Delete"}</button>
                </div>
              </article>)}
            </div>
          ) : <div className="rounded-[20px] border border-dashed border-[#dce5da] bg-white px-5 py-10 text-center"><span className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-[#edf3ec] text-xl text-[#54745a]">♙</span><h3 className="mt-3 text-sm font-semibold text-[#35453a]">Build your delivery team</h3><p className="mx-auto mt-1 max-w-sm text-[10px] leading-5 text-[#89958b]">Add a delivery person to assign restaurant orders and keep deliveries organized.</p><button type="button" onClick={openNewPerson} className="mt-4 min-h-10 rounded-full bg-[#385943] px-5 text-[10px] font-semibold text-white hover:bg-[#294632]">Add your first person</button></div>}
        </section>

        <section aria-labelledby="assignment-heading" className="mt-9 overflow-hidden rounded-[24px] border border-[#e7ece5] bg-white">
          <div className="flex flex-col justify-between gap-3 border-b border-[#edf0eb] px-5 py-5 sm:flex-row sm:items-end sm:px-7">
            <div><p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#8b988d]">Dispatch board</p><h2 id="assignment-heading" className="mt-1 text-lg font-semibold tracking-[-.035em] text-[#293a2f]">Order assignments <span className="ml-1 text-sm font-medium text-[#98a39a]">{orders.length}</span></h2><p className="mt-1 text-[10px] text-[#89958b]">Assign delivery people from the Orders dashboard before approving an order.</p></div>
            <span className="w-fit rounded-full bg-[#f4f6f2] px-3 py-1.5 text-[9px] font-semibold text-[#758278]">{assignedCount} assigned <span className="px-1 text-[#bac3b9]">·</span> {unassignedCount} unassigned</span>
          </div>
          {isLoading ? <div className="space-y-3 p-5 sm:p-7"><div className="h-24 animate-pulse rounded-2xl bg-[#f4f6f2]" /><div className="h-24 animate-pulse rounded-2xl bg-[#f4f6f2]" /></div> : orders.length ? (
            <div className="divide-y divide-[#edf0eb]">
              {orders.filter(order => order.status !=="Cancelled").map((order) => {
                return <article key={order._id} className="grid gap-4 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(220px,.55fr)] sm:items-center sm:px-7">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-[10px] font-semibold text-[#68776b]">#{order._id.slice(-8).toUpperCase()}</span><span className={`rounded-full px-2.5 py-1 text-[8px] font-bold ${activeStatus[order.status]}`}>{order.status}</span><span className="text-[9px] text-[#a0aaa1]">{new Date(order.placedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</span></div>
                    <p className="mt-2 truncate text-xs font-semibold text-[#3f4d42]">{order.items.map((item) => `${item.quantity}× ${item.name}`).join(", ")}</p>
                    <p className="mt-1 truncate text-[10px] text-[#89958b]">{order.deliveryAddress}</p>
                  </div>
                  <div className="rounded-xl bg-[#f7f8f5] p-3"><p className="text-[9px] font-bold uppercase tracking-[.12em] text-[#89958b]">Delivery person</p><p className="mt-1.5 text-xs font-semibold text-[#435247]">{order.deliveryPersonName ?? "Not assigned yet"}</p><Link href="/orders" className="mt-2 inline-flex text-[9px] font-semibold text-[#42674a] hover:underline">{order.deliveryPersonName ? "Manage assignment in orders →" : "Assign from orders →"}</Link></div>
                </article>;
              })}
            </div>
          ) : <div className="px-5 py-12 text-center"><span className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-[#f0f4ed] text-xl text-[#54745a]">⇢</span><h3 className="mt-3 text-sm font-semibold text-[#35453a]">No orders to dispatch</h3><p className="mt-1 text-[10px] text-[#89958b]">New customer orders will appear here.</p></div>}
        </section>
      </main>

      {isFormOpen ? <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !savingPerson) setIsFormOpen(false); }} className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#18271d]/45 p-4 backdrop-blur-[3px]">
        <section role="dialog" aria-modal="true" aria-labelledby="person-form-heading" className="my-auto w-full max-w-lg rounded-[24px] bg-white p-5 shadow-[0_28px_80px_-28px_rgba(20,41,27,.55)] sm:p-7">
          <div className="flex items-start justify-between gap-4"><div><p className="text-[9px] font-bold uppercase tracking-[.17em] text-[#78927b]">Delivery team</p><h2 id="person-form-heading" className="mt-1 text-xl font-semibold tracking-[-.04em] text-[#293a2f]">{editingPerson ? "Update person" : "Add a delivery person"}</h2><p className="mt-1 text-[10px] text-[#89958b]">Keep their contact details ready for dispatch.</p></div><button type="button" aria-label="Close dialog" onClick={() => setIsFormOpen(false)} className="flex size-9 items-center justify-center rounded-full bg-[#f3f6f1] text-lg text-[#68776b] hover:bg-[#e9f0e6]">×</button></div>
          <form onSubmit={(event) => void savePerson(event)} className="mt-6 space-y-4">
            <label className="block text-[10px] font-semibold text-[#5e6d61]">Username<input required minLength={3} maxLength={30} autoComplete="username" value={draft.username} onChange={(event) => setDraft((current) => ({ ...current, username: event.target.value }))} placeholder="e.g. arjun_kumar" className="mt-1.5 min-h-11 w-full rounded-xl border border-[#e1e8df] bg-[#fbfcfa] px-3.5 text-xs font-normal text-[#293a2f] outline-none focus:border-[#84a28a] focus:ring-4 focus:ring-[#385943]/10" /></label>
            {!editingPerson ? <label className="block text-[10px] font-semibold text-[#5e6d61]">Email address<input required type="email" maxLength={60} autoComplete="email" value={draft.email} onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))} placeholder="name@example.com" className="mt-1.5 min-h-11 w-full rounded-xl border border-[#e1e8df] bg-[#fbfcfa] px-3.5 text-xs font-normal text-[#293a2f] outline-none focus:border-[#84a28a] focus:ring-4 focus:ring-[#385943]/10" /></label> : null}
            <label className="block text-[10px] font-semibold text-[#5e6d61]">Mobile number<input required type="tel" inputMode="numeric" autoComplete="tel-national" pattern={phonePattern} maxLength={10} value={draft.phone} onChange={(event) => setDraft((current) => ({ ...current, phone: event.target.value.replace(/\D/g, "").slice(0, 10) }))} placeholder="10-digit mobile number" className="mt-1.5 min-h-11 w-full rounded-xl border border-[#e1e8df] bg-[#fbfcfa] px-3.5 text-xs font-normal text-[#293a2f] outline-none focus:border-[#84a28a] focus:ring-4 focus:ring-[#385943]/10" /></label>
            {actionError ? <p role="alert" className="rounded-xl bg-[#fff4f1] px-3.5 py-3 text-[10px] text-[#a34e43]">{actionError}</p> : null}
            <div className="flex justify-end gap-2 border-t border-[#edf0eb] pt-4"><button type="button" onClick={() => setIsFormOpen(false)} disabled={savingPerson} className="min-h-10 rounded-xl px-4 text-[10px] font-semibold text-[#7e8a80] hover:bg-[#f4f6f2]">Cancel</button><button type="submit" disabled={savingPerson} className="min-h-10 rounded-xl bg-[#385943] px-5 text-[10px] font-semibold text-white transition hover:bg-[#294632] disabled:opacity-60">{savingPerson ? "Saving…" : editingPerson ? "Save changes" : "Add person"}</button></div>
          </form>
        </section>
      </div> : null}
    </DashboardShell>
  );
}
