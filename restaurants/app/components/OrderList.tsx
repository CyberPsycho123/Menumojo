import type { JSX } from "react";
import { money, type Order } from "../data/dashboard";

export default function OrderList({ orders }: { orders: Order[] }): JSX.Element {
  return <div className="mt-3 divide-y divide-[#eff2ed]">{orders.map((order) => <div key={order.id} className="flex items-center gap-3 py-4"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f2f5f0] text-sm text-[#66806a]">⌁</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-2"><span className="text-xs font-semibold">{order.customer}</span><span className="text-[9px] text-[#9ca69d]">{order.id}</span></div><p className="mt-1 truncate text-[10px] text-[#8a968c]">{order.item}</p><span className="mt-2 inline-flex rounded-full bg-[#fff3df] px-2 py-1 text-[9px] font-semibold text-[#97733f]">{order.status}</span></div><div className="shrink-0 text-right"><p className="text-xs font-semibold">{money(order.total)}</p><p className="mt-1 text-[9px] text-[#9aa49b]">{order.time}</p></div></div>)}</div>;
}
