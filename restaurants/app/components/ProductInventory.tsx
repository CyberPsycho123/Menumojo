"use client";

import { useState, type FormEvent, type JSX } from "react";
import { useRestaurant, type RestaurantInput } from "./RestaurantProvider";
import ProductCard from "./ProductCard";
import type { FoodImage, RestaurantRecord } from "../data/dashboard";

function emptyRestaurant(): RestaurantInput {
  return {
    offer: "No offers", stocks: 0,
    food: { name: "", description: "", images: [{ src: "", alt: "" }], price: 0, isVegetarian: false },
  };
}

function restaurantInput(restaurant: RestaurantRecord | null): RestaurantInput {
  return restaurant ? {
    offer: ["Buy 1, get 1", "25% off", "Free delivery", "No offers"].includes(restaurant.offer ?? "") ? restaurant.offer : "No offers",
    stocks: restaurant.stocks,
    food: { ...restaurant.food, images: restaurant.food.images.map((image) => ({ ...image })) },
  } : emptyRestaurant();
}

function RestaurantDialog({ restaurant, isMenuItem = false, onClose, onSave }: { restaurant: RestaurantRecord | null; isMenuItem?: boolean; onClose: () => void; onSave: (input: RestaurantInput, selectedImages: Array<File | null>) => Promise<void> }): JSX.Element {
  const [draft, setDraft] = useState<RestaurantInput>(() => restaurantInput(restaurant));
  const [selectedImages, setSelectedImages] = useState<Array<File | null>>(() => restaurant?.food.images.map(() => null) ?? [null]);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const inputClass = "mt-2 h-11 w-full rounded-xl border border-[#e4e9e2] bg-white px-3.5 text-sm text-[#35453a] outline-none focus:border-[#66816c] focus:ring-4 focus:ring-[#66816c]/10";
  const labelClass = "block text-[10px] font-semibold text-[#536257]";

  function updateImage(index: number, key: keyof FoodImage, value: string): void {
    setDraft((current) => ({ ...current, food: { ...current.food, images: current.food.images.map((image, imageIndex) => imageIndex === index ? { ...image, [key]: value } : image) } }));
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError("");
    setIsSaving(true);
    try {
      await onSave({ ...draft, offer: (draft.offer ?? "").trim() }, selectedImages);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save this restaurant.");
    } finally {
      setIsSaving(false);
    }
  }

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18241f]/50 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section role="dialog" aria-modal="true" aria-labelledby="restaurant-dialog-title" className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-[26px] bg-[#fffdf9] shadow-2xl">
      <div className="sticky top-0 z-10 flex items-start justify-between border-b border-[#edf0ec] bg-[#fffdf9]/95 px-5 py-4 backdrop-blur sm:px-8 sm:py-5"><div><p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#738a77]">{isMenuItem ? "Menu item" : "Restaurant profile & featured dish"}</p><h2 id="restaurant-dialog-title" className="mt-1 text-xl font-semibold tracking-[-.05em] text-[#26352c] sm:text-2xl">{isMenuItem ? restaurant ? "Edit menu item" : "Add menu item" : restaurant ? "Edit your listing" : "Create your listing"}</h2></div><button type="button" aria-label="Close editor" onClick={onClose} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#f3f5f1] text-xl text-[#68766b]">×</button></div>
      <form onSubmit={submit} className="space-y-6 px-5 py-5 sm:px-8 sm:py-7">
        <section><div className="mb-3"><h3 className="text-xs font-bold text-[#35453a]">Restaurant details</h3><p className="mt-1 text-[10px] text-[#89958b]">Restaurant name and location are taken from your owner profile.</p></div><label className={`${labelClass} block max-w-sm`}>Offer<select required value={draft.offer ?? "No offers"} onChange={(event) => setDraft({ ...draft, offer: event.target.value })} className={inputClass}><option>Buy 1, get 1</option><option>25% off</option><option>Free delivery</option><option>No offers</option></select></label></section>
        <section className="border-t border-[#e9eee7] pt-5"><div className="mb-3"><h3 className="text-xs font-bold text-[#35453a]">Featured food</h3><p className="mt-1 text-[10px] text-[#89958b]">Add the dish, image gallery, and price customers will see.</p></div><div className="grid gap-4 sm:grid-cols-2"><label className={labelClass}>Food name<input required value={draft.food.name} onChange={(event) => setDraft({ ...draft, food: { ...draft.food, name: event.target.value } })} className={inputClass}/></label><label className={labelClass}>Price<input required type="number" min="0" step="0.01" value={draft.food.price} onChange={(event) => setDraft({ ...draft, food: { ...draft.food, price: Number(event.target.value) } })} className={inputClass}/></label><label className={`${labelClass} sm:col-span-2`}>Description<textarea required rows={3} value={draft.food.description} onChange={(event) => setDraft({ ...draft, food: { ...draft.food, description: event.target.value } })} className="mt-2 w-full resize-y rounded-xl border border-[#e4e9e2] px-3.5 py-3 text-sm leading-6 text-[#35453a] outline-none focus:border-[#66816c] focus:ring-4 focus:ring-[#66816c]/10"/></label></div>
          <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl bg-[#f3f7f1] px-4 py-3"><input type="checkbox" checked={draft.food.isVegetarian} onChange={(event) => setDraft({ ...draft, food: { ...draft.food, isVegetarian: event.target.checked } })} className="size-4 accent-[#52745b]"/><span><span className="block text-[11px] font-semibold text-[#35453a]">Vegetarian dish</span><span className="mt-0.5 block text-[10px] text-[#89958b]">Show the vegetarian label on this item.</span></span></label>
          <div className="mt-4 space-y-3">{draft.food.images.map((image, index) => <div key={index} className="grid gap-3 rounded-xl border border-[#e8ede6] bg-white p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><label className={labelClass}>Upload food photo<input required={!image.src && !selectedImages[index]} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => setSelectedImages((current) => current.map((file, imageIndex) => imageIndex === index ? event.target.files?.[0] ?? null : file))} className={`${inputClass} py-2`}/><span className="mt-1 block font-normal text-[#89958b]">{selectedImages[index]?.name ?? (image.src ? "Current photo saved; choose a file to replace it." : "JPG, PNG, WebP, or GIF. Up to 5 MB.")}</span></label><label className={labelClass}>Photo description<input required value={image.alt} onChange={(event) => updateImage(index, "alt", event.target.value)} placeholder="Dish plated on a table" className={inputClass}/></label>{draft.food.images.length > 1 ? <button type="button" onClick={() => { setDraft((current) => ({ ...current, food: { ...current.food, images: current.food.images.filter((_, imageIndex) => imageIndex !== index) } })); setSelectedImages((current) => current.filter((_, imageIndex) => imageIndex !== index)); }} className="h-11 rounded-lg px-3 text-[10px] font-semibold text-[#a85649] hover:bg-[#fff7f4]">Remove photo</button> : null}</div>)}</div><button type="button" disabled={draft.food.images.length >= 10} onClick={() => { setDraft((current) => ({ ...current, food: { ...current.food, images: [...current.food.images, { src: "", alt: "" }] } })); setSelectedImages((current) => [...current, null]); }} className="mt-3 text-[10px] font-semibold text-[#52745b] disabled:opacity-50">＋ Add another photo</button>
        </section>
        <section className="border-t border-[#e9eee7] pt-5"><div className="mb-3"><h3 className="text-xs font-bold text-[#35453a]">Inventory</h3><p className="mt-1 text-[10px] text-[#89958b]">Set the number of portions available to order.</p></div><label className={`${labelClass} max-w-[220px]`}>Stock quantity<input required type="number" min="0" step="1" value={draft.stocks} onChange={(event) => setDraft({ ...draft, stocks: Number(event.target.value) })} className={inputClass}/></label>{restaurant ? <p className="mt-3 text-[10px] text-[#89958b]">Current guest rating: {restaurant.rating.toFixed(1)} / 5</p> : null}</section>
        {error ? <p role="alert" className="rounded-xl bg-[#fff3f0] px-4 py-3 text-xs text-[#a74434]">{error}</p> : null}
        <div className="sticky bottom-0 flex justify-end gap-3 border-t border-[#edf0ec] bg-[#fffdf9]/95 pt-4 backdrop-blur"><button type="button" onClick={onClose} className="min-h-11 rounded-full px-5 text-xs font-semibold text-[#66746a] hover:bg-[#f3f5f1]">Cancel</button><button type="submit" disabled={isSaving} className="min-h-11 rounded-full bg-[#385943] px-6 text-xs font-semibold text-white hover:bg-[#294732] disabled:cursor-wait disabled:opacity-60">{isSaving ? "Saving…" : restaurant ? isMenuItem ? "Save item" : "Save listing" : isMenuItem ? "Add item" : "Create listing"}</button></div>
      </form>
    </section>
  </div>;
}

export default function ProductInventory({ eyebrow = "Menu management", title = "Your listing" }: { eyebrow?: string; title?: string }): JSX.Element {
  const { restaurant, menuItems, isLoading, error, saveRestaurant, saveMenuItem, removeMenuItem, removeRestaurant } = useRestaurant();
  const [editing, setEditing] = useState<RestaurantRecord | null | undefined>(undefined);
  const [isAddingMenuItem, setIsAddingMenuItem] = useState(false);
  const [isConfirmingRemove, setIsConfirmingRemove] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  async function save(input: RestaurantInput, selectedImages: Array<File | null>): Promise<void> {
    try {
      if (isAddingMenuItem || editing?.isMenuItem) {
        await saveMenuItem(input, selectedImages, editing?.menuItemId);
        setNotice(editing?.menuItemId ? "Menu item updated." : "Menu item added.");
      } else {
        await saveRestaurant(input, selectedImages);
        setNotice("Your restaurant listing is saved.");
      }
      setEditing(undefined);
      setIsAddingMenuItem(false);
      setActionError("");
    } catch (saveError) {
      setActionError(saveError instanceof Error ? saveError.message : "Unable to save your listing.");
      throw saveError;
    }
  }

  async function removeItem(item: RestaurantRecord): Promise<void> {
    if (!item.menuItemId) return;
    try {
      await removeMenuItem(item.menuItemId);
      setNotice(`${item.food.name} was removed from your menu.`);
      setActionError("");
    } catch (removeError) {
      setActionError(removeError instanceof Error ? removeError.message : "Unable to remove this menu item.");
    }
  }

  async function remove(): Promise<void> {
    try {
      await removeRestaurant();
      setIsConfirmingRemove(false);
      setNotice("Your restaurant listing was removed.");
      setActionError("");
    } catch (removeError) {
      setActionError(removeError instanceof Error ? removeError.message : "Unable to remove your listing.");
    }
  }

  return <section className="rounded-[22px] border border-[#e9ede7] bg-white p-4 sm:p-6 lg:p-7">
    <div className="flex flex-col justify-between gap-4 border-b border-[#edf1eb] pb-5 sm:flex-row sm:items-end"><div><p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#8b988d]">{eyebrow}</p><h2 className="mt-1 text-xl font-semibold tracking-[-.04em]">{title}</h2><p className="mt-1 text-[11px] text-[#89958b]">Manage the restaurant profile, featured food, and available stock.</p></div>{restaurant && !isLoading && !error ? <button type="button" onClick={() => { setIsAddingMenuItem(true); setEditing(null); }} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#385943] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-[#294732]">＋ Add item</button> : null}</div>
    {notice ? <p role="status" className="mt-4 rounded-xl border border-[#d8e8d6] bg-[#eef6ec] px-4 py-3 text-xs font-semibold text-[#416549]">{notice}</p> : null}
    {error || actionError ? <div role="alert" className="mt-4 rounded-xl border border-[#f1d7d0] bg-[#fff5f2] px-4 py-3 text-xs text-[#a74434]"><p>{actionError || error}</p>{!restaurant && !isLoading ? <p className="mt-1 text-[10px]">Check that you are signed in and the backend is running.</p> : null}</div> : null}
    {isLoading ? <div role="status" className="mt-5 animate-pulse rounded-[18px] bg-[#f4f7f2] p-5"><div className="h-24 rounded-xl bg-[#e7eee5]"/><div className="mt-4 h-4 w-1/3 rounded bg-[#e7eee5]"/><div className="mt-3 h-3 w-2/3 rounded bg-[#e7eee5]"/></div> : restaurant ? <div className="mt-5 grid gap-4 lg:grid-cols-2"><ProductCard restaurant={restaurant} onEdit={(item) => { setIsAddingMenuItem(false); setEditing(item); }} onRequestRemove={() => setIsConfirmingRemove(true)}/>{menuItems.map((item) => <ProductCard key={item.menuItemId} restaurant={item} onEdit={(selected) => { setIsAddingMenuItem(false); setEditing(selected); }} onRequestRemove={() => void removeItem(item)}/>)}</div> : error ? null : <div className="mt-5 flex flex-col items-center rounded-[20px] border border-dashed border-[#dfe7de] bg-[#fbfcfa] px-5 py-12 text-center"><span aria-hidden="true" className="flex size-12 items-center justify-center rounded-full bg-[#edf3eb] text-2xl text-[#64806a]">✦</span><h3 className="mt-4 text-sm font-semibold text-[#435247]">Your restaurant listing is ready to set up</h3><p className="mt-1 max-w-sm text-xs leading-5 text-[#89958b]">Add your restaurant details, featured food, images, and stock to start managing your MenuMojo listing.</p><button type="button" onClick={() => { setIsAddingMenuItem(false); setEditing(null); }} className="mt-5 min-h-10 rounded-xl bg-[#385943] px-4 text-xs font-semibold text-white hover:bg-[#294732]">Create restaurant listing</button></div>}
    {isConfirmingRemove ? <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#18241f]/45 p-4 backdrop-blur-sm"><section role="alertdialog" aria-modal="true" aria-labelledby="remove-listing-title" className="w-full max-w-md rounded-[22px] bg-white p-6 shadow-2xl"><h3 id="remove-listing-title" className="text-lg font-semibold text-[#26352c]">Remove this restaurant listing?</h3><p className="mt-2 text-xs leading-5 text-[#78867b]">This permanently deletes the restaurant profile and its featured food from the database.</p>{actionError ? <p role="alert" className="mt-3 text-xs text-[#a74434]">{actionError}</p> : null}<div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setIsConfirmingRemove(false)} className="min-h-10 rounded-full px-4 text-xs font-semibold text-[#66746a] hover:bg-[#f3f5f1]">Keep listing</button><button type="button" onClick={() => void remove()} className="min-h-10 rounded-full bg-[#a94d40] px-4 text-xs font-semibold text-white hover:bg-[#923d32]">Remove listing</button></div></section></div> : null}
    {editing !== undefined ? <RestaurantDialog key={editing?._id ?? (isAddingMenuItem ? "new-menu-item" : "new-restaurant")} restaurant={editing} isMenuItem={isAddingMenuItem || editing?.isMenuItem === true} onClose={() => { setEditing(undefined); setIsAddingMenuItem(false); }} onSave={save}/> : null}
  </section>;
}
