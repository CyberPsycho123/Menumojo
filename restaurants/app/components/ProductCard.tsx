"use client";

import type { JSX } from "react";
import { money, type RestaurantRecord } from "../data/dashboard";
import { backendConfig } from "../config/connection";

export default function ProductCard({ restaurant, onEdit, onRequestRemove }: {
  restaurant: RestaurantRecord;
  onEdit: (restaurant: RestaurantRecord) => void;
  onRequestRemove: () => void;
}): JSX.Element {
  const cover = restaurant?.food?.images[0];
  const inStock = restaurant?.stocks > 0;
  const coverUrl = cover?.src.startsWith("/") ? `${backendConfig.server}${cover.src}` : cover?.src;

  return <article className="grid gap-4 rounded-[20px] border border-[#e8ede6] bg-white p-3 transition hover:border-[#d9e3d8] hover:shadow-[0_14px_36px_-30px_rgba(36,54,41,.4)] sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-center sm:p-4">
    <div className="relative h-28 overflow-hidden rounded-[15px] bg-[#e9eee8] sm:h-24">
      {coverUrl ? <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={coverUrl} alt={cover?.alt ?? restaurant?.food?.name ?? "Menu item"} loading="lazy" decoding="async" className="size-full object-cover object-center" />
      </> : null}
    </div>
    <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="text-[9px] font-bold uppercase tracking-[.16em] text-[#8b988d]">{restaurant?.district}, {restaurant?.state}</span><span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${inStock ? "bg-[#edf5eb] text-[#41654a]" : "bg-[#f2f1ed] text-[#777a70]"}`}><span className="mr-1">●</span>{inStock ? `${restaurant?.stocks} in stock` : "Out of stock"}</span>{restaurant?.food?.isVegetarian ? <span className="rounded-full bg-[#edf5eb] px-2.5 py-1 text-[9px] font-semibold text-[#41654a]">Vegetarian</span> : null}</div><h3 className="mt-1.5 truncate text-sm font-semibold tracking-[-.025em] text-[#293a2f]">{restaurant?.food?.name}</h3><p className="mt-1 line-clamp-2 text-[11px] leading-[18px] text-[#818d83]">{restaurant?.food?.description}</p><p className="mt-2 text-[10px] text-[#8c988e]">{restaurant.name} <span className="px-1">·</span> Rating {restaurant?.rating?.toFixed(1)}</p></div>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eff2ed] pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0"><p className="text-lg font-semibold tracking-[-.04em] text-[#293a2f]">{money(restaurant?.food?.price)}</p><div className="flex gap-2"><button type="button" onClick={() => onEdit(restaurant)} className="min-h-9 rounded-lg border border-[#dce5dc] px-4 text-[10px] font-semibold text-[#3e6147] transition hover:border-[#52745b] hover:bg-[#f5f8f4]">Edit</button><button type="button" onClick={onRequestRemove} className="min-h-9 rounded-lg border border-[#f0ded9] px-4 text-[10px] font-semibold text-[#a85649] transition hover:bg-[#fff7f4]">Remove</button></div></div>
  </article>;
}
