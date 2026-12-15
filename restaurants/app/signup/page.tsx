"use client";

import Link from "next/link";
import { useState, type FormEvent, type JSX } from "react";
import { getIndianDistricts, indianStates } from "../data/india-locations";
import {account} from "../config/appwriteconfig";
import {ID} from "appwrite";
import { backendConfig } from "../config/connection";
import { readAuthResponse } from "../config/authResponse";
import Verify from "../components/verify";
import GoogleMap from "../components/GoogleMap";

type OwnerSignupFields = {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  restaurant_name: string;
  phonenumber: string;
  address: string;
  pincode: string;
  state: string;
  district: string;
};

const initialFields: OwnerSignupFields = {
  username: "",
  email: "",
  password: "",
  confirmPassword: "",
  restaurant_name: "",
  phonenumber: "",
  address: "",
  pincode: "",
  state: "",
  district: "",
};

const fieldClass = "mt-1.5 h-11 w-full rounded-xl border border-[#e3e9e1] bg-[#fbfcfa] px-3.5 text-sm outline-none transition placeholder:text-[#b0b9b0] focus:border-[#739477] focus:ring-4 focus:ring-[#739477]/10";

export default function RestaurantSignupPage(): JSX.Element {
  const [fields, setFields] = useState(initialFields);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingVerification, setPendingVerification] = useState<{ userId: string; tokenId: string; fields: OwnerSignupFields } | null>(null);
  const selectedState = indianStates.find((state) => state.name === fields.state);
  const districts = selectedState ? getIndianDistricts(selectedState) : [];

  function updateField(field: keyof OwnerSignupFields, value: string): void {
    setFields((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setMessage("");
    if (fields.password !== fields.confirmPassword) {
      setMessage("Your passwords do not match.");
      return;
    }
    if (!fields.address.trim()) {
      setMessage("Choose your restaurant’s street address on the map before continuing.");
      return;
    }
    if (!fields.state.trim() || !fields.district.trim()) {
      setMessage("Choose a map result that includes its state and district.");
      return;
    }

    setIsSubmitting(true);
    try {
      const checkResponse = await fetch(`${backendConfig.server}/ownerauth/check-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fields.email.trim().toLowerCase() }),
      });
      const checkData = await readAuthResponse(checkResponse, "signup");
      if (checkData.exists) {
        throw new Error(checkData.message ?? "An owner account with this email already exists. Please sign in.");
      }
      if (!checkResponse.ok || !checkData.success) {
        throw new Error(checkData.message ?? "Unable to check this email. Please try again.");
      }

      const token = await account.createEmailToken({userId: ID.unique(),email: fields.email.trim().toLowerCase()});
      setPendingVerification({ userId: token.userId, tokenId: token.$id, fields });
    } catch (error: unknown) {
      setMessage(error instanceof TypeError
        ? "Unable to connect to MenuMojo. Check that the backend is running."
        : error instanceof Error ? error.message : "Unable to create your account. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (pendingVerification) return <Verify {...pendingVerification} route="signup" onCancel={() => setPendingVerification(null)} />;

  return (
    <main className="min-h-screen bg-[#f3f6f0] px-4 py-8 text-[#26352c] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-[1040px]">
        <header className="mb-6 flex items-center justify-between gap-4"><Link href="/" className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-[14px] bg-[#385943] text-xl font-bold text-white">m</span><span><b className="block text-sm tracking-tight">menumojo</b><small className="text-[9px] font-semibold uppercase tracking-[.17em] text-[#91a095]">Partner studio</small></span></Link><p className="hidden text-xs text-[#89958b] sm:block">Already have an owner account? <Link href="/login" className="font-semibold text-[#42674a] hover:underline">Sign in</Link></p></header>
        <section className="overflow-hidden rounded-[28px] border border-white bg-white shadow-[0_28px_80px_-44px_rgba(37,55,40,.35)]">
          <div className="relative overflow-hidden bg-[#304f38] px-6 py-7 text-white sm:px-10 sm:py-9"><div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-28 size-64 rounded-full border border-white/10" /><p className="relative text-[10px] font-bold uppercase tracking-[.22em] text-[#e6c38f]">Start your MenuMojo journey</p><h1 className="relative mt-2 text-3xl font-semibold tracking-[-.06em] sm:text-4xl">Set up your restaurant account</h1><p className="relative mt-2 max-w-2xl text-sm leading-6 text-white/65">A few details now, then you can take care of your menu and restaurant from one calm workspace.</p></div>
          <form onSubmit={handleSubmit} className="p-5 sm:p-9">
            <section aria-labelledby="owner-details-heading"><div className="mb-4 flex items-center gap-3"><span className="grid size-8 place-items-center rounded-full bg-[#edf3eb] text-xs font-bold text-[#42674a]">01</span><div><h2 id="owner-details-heading" className="text-sm font-semibold">Owner details</h2><p className="mt-0.5 text-[11px] text-[#89958b]">These details secure your dashboard account.</p></div></div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className="text-xs font-semibold text-[#526255]">Username<input className={fieldClass} autoComplete="username" required minLength={3} maxLength={30} value={fields.username} onChange={(event) => updateField("username", event.target.value)} placeholder="yourname" /></label>
                <label className="text-xs font-semibold text-[#526255]">Email address<input className={fieldClass} autoComplete="email" type="email" required value={fields.email} onChange={(event) => updateField("email", event.target.value)} placeholder="you@restaurant.com" /></label>
                <label className="text-xs font-semibold text-[#526255]">Phone number<input className={fieldClass} autoComplete="tel" type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} required value={fields.phonenumber} onChange={(event) => updateField("phonenumber", event.target.value.replace(/\D/g, ""))} placeholder="10-digit mobile number" /></label>
                <label className="text-xs font-semibold text-[#526255]">Password<input className={fieldClass} autoComplete="new-password" type="password" required minLength={8} maxLength={128} value={fields.password} onChange={(event) => updateField("password", event.target.value)} placeholder="At least 8 characters" /></label>
                <label className="text-xs font-semibold text-[#526255]">Confirm password<input className={fieldClass} autoComplete="new-password" type="password" required minLength={8} maxLength={128} value={fields.confirmPassword} onChange={(event) => updateField("confirmPassword", event.target.value)} placeholder="Enter your password again" /></label>
              </div>
            </section>
            <section aria-labelledby="restaurant-details-heading" className="mt-8 border-t border-[#edf1eb] pt-7"><div className="mb-4 flex items-center gap-3"><span className="grid size-8 place-items-center rounded-full bg-[#f6f0e6] text-xs font-bold text-[#9a7846]">02</span><div><h2 id="restaurant-details-heading" className="text-sm font-semibold">Restaurant details</h2><p className="mt-0.5 text-[11px] text-[#89958b]">We’ll use these to identify your restaurant on MenuMojo.</p></div></div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className="text-xs font-semibold text-[#526255] sm:col-span-2 lg:col-span-1">Restaurant name<input className={fieldClass} autoComplete="organization" required maxLength={120} value={fields.restaurant_name} onChange={(event) => updateField("restaurant_name", event.target.value)} placeholder="The Sunday Table" /></label>
                <div className="sm:col-span-2">
                  <p className="text-xs font-semibold text-[#526255]">Choose restaurant location <span className="text-[#d96849]">*</span></p>
                  <div className="mt-1.5">
                    <GoogleMap onLocationSelect={({ address, state, district }) => setFields((current) => ({ ...current, address, state, district }))} />
                  </div>
                  <div
                    id="street-address"
                    role="status"
                    aria-live="polite"
                    className={`mt-3 min-h-11 rounded-xl border px-3.5 py-2.5 text-sm leading-6 ${fields.address ? "border-[#d8e3d4] bg-[#f5f8f2] text-[#354d39]" : "border-dashed border-[#e3e9e1] bg-[#f7f8f5] text-[#89958b]"}`}
                  >
                    {fields.address || "The selected restaurant address will appear here."}
                  </div>
                </div>
                <label className="text-xs font-semibold text-[#526255]">State<select className={`${fieldClass} cursor-not-allowed opacity-70`} autoComplete="address-level1" required disabled value={fields.state}><option value="">Choose a map location</option>{fields.state && !indianStates.some((state) => state.name === fields.state) ? <option value={fields.state}>{fields.state}</option> : null}{indianStates.map((state) => <option key={state.code} value={state.name}>{state.name}</option>)}</select></label>
                <label className="text-xs font-semibold text-[#526255]">District<select className={`${fieldClass} cursor-not-allowed opacity-70`} autoComplete="address-level2" required disabled value={fields.district}><option value="">Choose a map location</option>{fields.district && !districts.some((district) => district.name === fields.district) ? <option value={fields.district}>{fields.district}</option> : null}{districts.map((district) => <option key={district.code} value={district.name}>{district.name}</option>)}</select></label>
                <label className="text-xs font-semibold text-[#526255]">PIN code<input className={fieldClass} autoComplete="postal-code" inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} required value={fields.pincode} onChange={(event) => updateField("pincode", event.target.value.replace(/\D/g, ""))} placeholder="6-digit PIN code" /></label>
              </div>
            </section>
            {message ? <p role="alert" className="mt-6 rounded-xl border border-[#f0d5ce] bg-[#fff6f3] px-4 py-3 text-xs leading-5 text-[#a74434]">{message}</p> : null}
            <div className="mt-7 flex flex-col-reverse gap-4 border-t border-[#edf1eb] pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-[#89958b] sm:hidden">Already have an account? <Link href="/login" className="font-semibold text-[#42674a]">Sign in</Link></p><p className="max-w-md text-[10px] leading-5 text-[#9aa49a]">By creating an account, you confirm these details belong to you or your restaurant.</p><button type="submit" disabled={isSubmitting} className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-xl bg-[#385943] px-7 text-sm font-semibold text-white shadow-[0_8px_20px_-10px_rgba(56,89,67,.7)] transition hover:bg-[#294732] disabled:cursor-wait disabled:opacity-60">{isSubmitting ? "Creating account…" : "Create owner account"}</button></div>
          </form>
        </section>
      </div>
    </main>
  );
}
