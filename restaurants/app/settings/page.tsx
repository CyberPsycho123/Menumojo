"use client";

import { useState, type FormEvent, type JSX } from "react";
import DashboardShell from "../components/DashboardShell";
import { useRestaurant, type OwnerProfile } from "../components/RestaurantProvider";
import { backendConfig } from "../config/connection";
import { getIndianDistricts, indianStates } from "../data/india-locations";
import GoogleMap from "../components/GoogleMap";

function OwnerProfileSettings({ owner }: { owner: OwnerProfile }): JSX.Element {
  const { updateOwnerProfile } = useRestaurant();
  const [draft, setDraft] = useState<OwnerProfile>({ ...owner });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const selectedState = indianStates.find((item) => item.name === draft.state);
  const districts = selectedState ? getIndianDistricts(selectedState) : [];
  const inputClass = "mt-2 h-11 w-full rounded-xl border border-[#e5eae3] bg-[#fbfcfa] px-3 text-xs font-medium text-[#435247] outline-none focus:border-[#829b84]";
  const labelClass = "text-[10px] font-semibold text-[#859187]";

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!draft.address.trim() || !draft.state.trim() || !draft.district.trim()) {
      setError("Choose a map result that includes the restaurant address, state, and district.");
      return;
    }
    setIsSaving(true);
    try {
      const updatedOwner = await updateOwnerProfile({
        ...draft,
        username: draft.username.trim(),
        email: draft.email.trim(),
        restaurant_name: draft.restaurant_name.trim(),
        phonenumber: draft.phonenumber.replace(/\D/g, ""),
        address: draft.address.trim(),
        pincode: draft.pincode.replace(/\D/g, ""),
      });
      setDraft(updatedOwner);
      setMessage("Owner profile saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save your owner profile.");
    } finally {
      setIsSaving(false);
    }
  }

  async function logout(): Promise<void> {
    if (!backendConfig.server) {
      setError("Restaurant service is not configured.");
      return;
    }
    setIsLoggingOut(true);
    setError("");
    try {
      const response = await fetch(`${backendConfig.server}/ownerauth/logout`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Unable to log out. Please try again.");
      window.location.replace("/login");
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : "Unable to log out. Please try again.");
      setIsLoggingOut(false);
    }
  }

  return <form onSubmit={submit} className="max-w-4xl rounded-[22px] border border-[#e9ede7] bg-white p-5 sm:p-8">
    <div><p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#8b988d]">Owner account</p><h2 className="mt-1 text-lg font-semibold">Personal and restaurant details</h2><p className="mt-1 text-[11px] text-[#89958b]">These details are saved to your owner account.</p></div>
    <div className="mt-6 grid gap-5 sm:grid-cols-2">
      <label className={labelClass}>Username<input required minLength={3} maxLength={30} autoComplete="username" value={draft.username} onChange={(event) => setDraft((current) => ({ ...current, username: event.target.value }))} className={inputClass}/></label>
      <label className={labelClass}>Restaurant name<input required maxLength={120} autoComplete="organization" value={draft.restaurant_name} onChange={(event) => setDraft((current) => ({ ...current, restaurant_name: event.target.value }))} className={inputClass}/></label>
      <label className={labelClass}>Phone number<input required type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} autoComplete="tel" value={draft.phonenumber} onChange={(event) => setDraft((current) => ({ ...current, phonenumber: event.target.value.replace(/\D/g, "") }))} className={inputClass}/></label>
      <div className="sm:col-span-2">
        <p className={labelClass}>Choose restaurant location <span className="text-[#d96849]">*</span></p>
        <div className="mt-2">
          <GoogleMap onLocationSelect={({ address, state, district }) => setDraft((current) => ({ ...current, address, state, district }))} />
        </div>
        <div
          id="street-address"
          role="status"
          aria-live="polite"
          className={`mt-3 min-h-11 rounded-xl border px-3.5 py-2.5 text-sm leading-6 ${draft.address ? "border-[#d8e3d4] bg-[#f5f8f2] text-[#354d39]" : "border-dashed border-[#e3e9e1] bg-[#f7f8f5] text-[#89958b]"}`}
        >
          {draft.address || "The selected restaurant address will appear here."}
        </div>
      </div>
      <label className={labelClass}>State<select required autoComplete="address-level1" disabled value={draft.state} className={`${inputClass} cursor-not-allowed opacity-70`}><option value="">Choose a map location</option>{draft.state && !indianStates.some((item) => item.name === draft.state) ? <option value={draft.state}>{draft.state}</option> : null}{indianStates.map((item) => <option key={item.code} value={item.name}>{item.name}</option>)}</select></label>
      <label className={labelClass}>District<select required autoComplete="address-level2" disabled value={draft.district} className={`${inputClass} cursor-not-allowed opacity-70`}><option value="">Choose a map location</option>{draft.district && !districts.some((item) => item.name === draft.district) ? <option value={draft.district}>{draft.district}</option> : null}{districts.map((item) => <option key={item.code} value={item.name}>{item.name}</option>)}</select></label>
      <label className={labelClass}>PIN code<input required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} autoComplete="postal-code" value={draft.pincode} onChange={(event) => setDraft((current) => ({ ...current, pincode: event.target.value.replace(/\D/g, "") }))} className={inputClass}/></label>
    </div>
    {message ? <p role="status" className="mt-5 rounded-xl border border-[#d8e8d6] bg-[#eef6ec] px-4 py-3 text-xs font-semibold text-[#416549]">{message}</p> : null}
    {error ? <p role="alert" className="mt-5 rounded-xl border border-[#f1d7d0] bg-[#fff5f2] px-4 py-3 text-xs text-[#a74434]">{error}</p> : null}
    <div className="mt-7 flex flex-wrap justify-between gap-3 border-t border-[#edf0ec] pt-5"><button type="button" disabled={isLoggingOut} onClick={() => void logout()} className="min-h-11 rounded-xl border border-[#f0ded9] px-5 text-xs font-semibold text-[#a34e43] hover:bg-[#fff4f1] disabled:cursor-wait disabled:opacity-60">{isLoggingOut ? "Logging out…" : "Log out"}</button><button type="submit" disabled={isSaving || isLoggingOut} className="min-h-11 rounded-xl bg-[#385943] px-5 text-xs font-semibold text-white hover:bg-[#294732] disabled:cursor-wait disabled:opacity-60">{isSaving ? "Saving…" : "Save owner profile"}</button></div>
  </form>;
}

export default function SettingsPage(): JSX.Element {
  const { owner, isLoading, error } = useRestaurant();
  return <DashboardShell active="Settings"><main className="mx-auto max-w-[1500px] px-4 pb-24 pt-7 sm:px-7 sm:pt-9 lg:px-10 lg:pb-14">
    <div className="mb-7"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#78927b]">{owner?.restaurant_name ?? "Owner workspace"} <span className="px-1 text-[#c1c9c0]">/</span> Settings</p><h1 className="mt-2 text-[clamp(1.8rem,4vw,2.5rem)] font-semibold tracking-[-.06em]">Settings</h1><p className="mt-1.5 text-xs text-[#89958b]">Manage your owner account details.</p></div>
    {isLoading ? <div role="status" className="h-64 max-w-4xl animate-pulse rounded-[22px] bg-white"/> : owner ? <OwnerProfileSettings key={owner.email} owner={owner}/> : <p role="alert" className="max-w-4xl rounded-xl bg-[#fff5f2] p-4 text-xs text-[#a74434]">{error || "Unable to load your owner profile."}</p>}
  </main></DashboardShell>;
}
