"use client";

import Link from "next/link";
import { useState, type FormEvent, type JSX } from "react";
import { backendConfig } from "../config/connection";
import { account } from "../config/appwriteconfig";
import { readAuthResponse } from "../config/authResponse";
import Verify from "../components/verify";
import { ID } from "appwrite";

export default function RestaurantLoginPage(): JSX.Element {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingVerification, setPendingVerification] = useState<{ userId: string; tokenId: string; fields: { email: string; password: string } } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setMessage("");
    if (!backendConfig.server) {
      setMessage("Restaurant service is not configured. Set NEXT_PUBLIC_SERVER_URL and restart the app.");
      return;
    }

    setIsSubmitting(true);
    try {
      const fields = { email: email.trim().toLowerCase(), password };
      const response = await fetch(`${backendConfig.server}/ownerauth/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      const data = await readAuthResponse(response, "login");
      if (!response.ok || !data.success) throw new Error(data.message ?? "Unable to create your account.");
      await fetch(`${backendConfig.server}/ownerauth/logout`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      const token = await account.createEmailToken({ userId: ID.unique(), email: fields.email.trim().toLowerCase() });
      setPendingVerification({ userId: token.userId, tokenId: token.$id, fields });
    } catch (error: unknown) {
      setMessage(error instanceof TypeError
        ? "Unable to connect to MenuMojo. Check that the backend is running."
        : error instanceof Error ? error.message : "Unable to sign in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (pendingVerification) return <Verify {...pendingVerification} route="login" onCancel={() => setPendingVerification(null)} />;

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#f3f6f0] px-4 py-10 text-[#26352c] sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute -left-36 -top-40 size-[28rem] rounded-full bg-[#dce9d9] blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -right-24 size-[30rem] rounded-full bg-[#efe3cd] blur-3xl" />
      <section className="relative grid w-full max-w-[980px] overflow-hidden rounded-[30px] border border-white bg-white shadow-[0_32px_90px_-45px_rgba(37,55,40,.38)] md:min-h-[610px] md:grid-cols-[.92fr_1.08fr]">
        <div className="relative flex min-h-52 flex-col justify-between overflow-hidden bg-[#304f38] p-7 text-white sm:p-10 md:min-h-full md:p-12">
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -right-20 size-72 rounded-full border border-white/10" />
          <div className="relative flex items-center gap-3"><span className="grid size-11 place-items-center rounded-[15px] bg-[#e6b975] text-xl font-bold text-[#304f38]">m</span><span><b className="block text-base tracking-tight">menumojo</b><small className="text-[9px] font-semibold uppercase tracking-[.2em] text-white/55">Partner studio</small></span></div>
          <div className="relative mt-8"><p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#e6c38f]">Welcome back</p><h1 className="mt-3 max-w-sm text-4xl font-semibold leading-[1.04] tracking-[-.06em] sm:text-[46px]">Your kitchen.<br /><span className="font-serif font-medium italic text-[#e9c99a]">Your story.</span></h1><p className="mt-4 max-w-xs text-sm leading-6 text-white/65">Sign in to keep your menu fresh and your restaurant moving.</p></div>
          <p className="relative mt-8 text-[10px] text-white/45">Made for the people behind every great meal.</p>
        </div>
        <div className="flex items-center px-6 py-9 sm:px-12 md:px-14">
          <div className="mx-auto w-full max-w-[390px]">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#78927b]">Restaurant owner</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-.06em]">Sign in to your account</h2>
            <p className="mt-2 text-sm leading-6 text-[#89958b]">Manage your restaurant, products, and orders.</p>
            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <label className="block"><span className="mb-2 block text-xs font-semibold text-[#526255]">Email address</span><input autoComplete="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@restaurant.com" className="h-12 w-full rounded-xl border border-[#e3e9e1] bg-[#fbfcfa] px-4 text-sm outline-none transition placeholder:text-[#aeb8ae] focus:border-[#739477] focus:ring-4 focus:ring-[#739477]/10" /></label>
              <label className="block"><span className="mb-2 block text-xs font-semibold text-[#526255]">Password</span><input autoComplete="current-password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" className="h-12 w-full rounded-xl border border-[#e3e9e1] bg-[#fbfcfa] px-4 text-sm outline-none transition placeholder:text-[#aeb8ae] focus:border-[#739477] focus:ring-4 focus:ring-[#739477]/10" /></label>
              {message ? <p role="alert" className="rounded-xl border border-[#f0d5ce] bg-[#fff6f3] px-4 py-3 text-xs leading-5 text-[#a74434]">{message}</p> : null}
              <button type="submit" disabled={isSubmitting} className="flex h-12 w-full items-center justify-center rounded-xl bg-[#385943] text-sm font-semibold text-white shadow-[0_8px_20px_-10px_rgba(56,89,67,.7)] transition hover:bg-[#294732] disabled:cursor-wait disabled:opacity-60">{isSubmitting ? "Signing in…" : "Sign in to dashboard"}</button>
            </form>
            <p className="mt-7 text-center text-sm text-[#839087]">New to MenuMojo? <Link href="/signup" className="font-semibold text-[#42674a] hover:underline">Create an owner account</Link></p>
            <Link href="/" className="mt-8 block text-center text-xs font-medium text-[#9aa49a] hover:text-[#42674a]">← Back to dashboard</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
