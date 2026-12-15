"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type JSX } from "react";
import { ID } from "appwrite";
import { account } from "../config/appwriteconfig";
import { backendConfig } from "../config/connection";
import Verify from "../components/verify";
import { useDeliverySession } from "../components/DeliverySessionProvider";

type PendingVerification = {
  userId: string;
  tokenId: string;
  fields: { email: string };
};

export default function DeliveryLoginPage(): JSX.Element {
  const router = useRouter();
  const { setSession } = useDeliverySession();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingVerification, setPendingVerification] = useState<PendingVerification | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setMessage("");
    if (!backendConfig.server) {
      setMessage("Delivery service is not configured. Set NEXT_PUBLIC_SERVER_URL and restart the app.");
      return;
    }

    setIsSubmitting(true);
    let backendLoginSucceeded = false;
    try {
      const fields = { email: email.trim().toLowerCase() };
      const response = await fetch(`${backendConfig.server}/deliveryauth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
        credentials: "include",
      });
      const data: { success?: boolean; message?: string } = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? "No delivery account was found for that email.");
      }
      backendLoginSucceeded = true;

      const token = await account.createEmailToken({ userId: ID.unique(), email: fields.email });
      setPendingVerification({ userId: token.userId, tokenId: token.$id, fields });
    } catch (error) {
      if (backendLoginSucceeded) {
        await fetch(`${backendConfig.server}/deliveryauth/logout`, {
          method: "POST",
          credentials: "include",
          cache: "no-store",
        }).catch(() => undefined);
      }
      setMessage(error instanceof Error ? error.message : "Unable to start verification. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function cancelVerification(): Promise<void> {
    await fetch(`${backendConfig.server}/deliveryauth/logout`, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
    }).catch(() => undefined);
    setPendingVerification(null);
  }

  if (pendingVerification) {
    return (
      <Verify
        {...pendingVerification}
        onCancel={() => void cancelVerification()}
        onVerified={({ person, orders }) => {
          setSession(person, orders, pendingVerification.fields.email);
          router.replace("/");
        }}
      />
    );
  }

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#f2efff] px-4 py-8 text-[#20174b] sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute -left-36 -top-40 size-[30rem] rounded-full bg-[#c9bfff]/45 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-44 -right-32 size-[32rem] rounded-full bg-[#dcff63]/40 blur-3xl" />
      <section className="relative grid w-full max-w-[980px] overflow-hidden rounded-[30px] border border-white/80 bg-[#fffefa] shadow-[0_35px_100px_-45px_rgba(66,48,120,.4)] md:min-h-[590px] md:grid-cols-[.9fr_1.1fr]">
        <div className="relative isolate flex min-h-[220px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#7660f2] via-[#6449e8] to-[#3d2d92] p-6 text-white sm:p-9 md:min-h-full md:p-11">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 -z-10 size-[330px] rounded-full border border-white/15" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 -z-10 size-[270px] rounded-full bg-[#dcff63]" />
          <Link href="/" className="inline-flex w-fit items-center gap-3"><span className="grid size-10 place-items-center rounded-[14px] bg-[#dcff63] text-xl font-black text-[#6449e8]">m</span><span><b className="block text-sm tracking-tight">menumojo</b><small className="mt-0.5 block text-[8px] font-bold uppercase tracking-[.18em] text-white/60">Delivery crew</small></span></Link>
          <div className="relative mt-8 md:mt-0"><p className="text-[9px] font-extrabold uppercase tracking-[.2em] text-[#dcff63]">The delivery crew</p><h1 className="mt-3 text-4xl font-black leading-[.9] tracking-[-.08em] sm:text-5xl">One email.<br />One code.<br /><span className="text-[#dcff63]">Your route.</span></h1><p className="mt-4 max-w-xs text-xs leading-5 text-white/70">A quick, secure check-in to see the deliveries assigned to you.</p></div>
          <p className="relative mt-8 hidden text-[9px] font-bold uppercase tracking-[.13em] text-white/60 md:block">Clear stops. Better shifts.</p>
        </div>

        <div className="flex items-center px-6 py-8 sm:px-10 sm:py-10 lg:px-14">
          <div className="mx-auto w-full max-w-[390px]">
            <div className="mb-6 grid size-12 place-items-center rounded-[16px] border border-[#e5e0fb] bg-[#f2efff] text-[#6449e8] shadow-sm">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></svg>
            </div>
            <span className="rounded-full bg-[#f0edfc] px-3 py-1.5 text-[8px] font-extrabold uppercase tracking-[.16em] text-[#7768ba]">Email sign-in</span>
            <h2 className="mt-5 text-3xl font-black leading-[.95] tracking-[-.07em]">Welcome to<br /><span className="text-[#6449e8]">your delivery desk.</span></h2>
            <p className="mt-3 text-xs leading-5 text-[#858098]">Enter the email registered with your restaurant. We’ll send a one-time code to confirm it’s you.</p>
            {message ? <p role="alert" className="mt-5 rounded-xl border border-[#f1c5bf] bg-[#fff2f0] px-3.5 py-3 text-[11px] leading-5 text-[#a44235]">{message}</p> : null}
            <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-4">
              <label htmlFor="delivery-email" className="block text-[9px] font-extrabold uppercase tracking-[.12em] text-[#5f5878]">Email address
                <span className="relative mt-2 block">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#9b95b2]" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></svg>
                  <input id="delivery-email" required type="email" autoComplete="email" maxLength={60} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" className="min-h-[52px] w-full rounded-xl border border-[#e2def0] bg-[#faf9ff] pl-10 pr-3.5 text-sm font-medium normal-case tracking-normal text-[#20174b] outline-none transition placeholder:font-normal placeholder:text-[#aaa5bb] focus:border-[#806be9] focus:bg-white focus:ring-4 focus:ring-[#6449e8]/10" />
                </span>
              </label>
              <button type="submit" disabled={isSubmitting} className="group inline-flex min-h-12 w-full items-center justify-between rounded-xl bg-[#20174b] px-4 text-[10px] font-extrabold uppercase tracking-[.12em] text-white transition hover:bg-[#372b72] disabled:cursor-wait disabled:opacity-60"><span>{isSubmitting ? "Checking your email…" : "Send sign-in code"}</span><span className="flex size-7 items-center justify-center rounded-full bg-[#dcff63] text-[#20174b] transition-transform group-hover:translate-x-0.5">→</span></button>
            </form>
            <div className="mt-6 flex items-start gap-2.5 border-t border-[#ece8f5] pt-4 text-[10px] leading-5 text-[#9690a8]"><span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-[#f0edfc] text-[8px] font-black text-[#7768ba]">i</span>Use the same email your restaurant manager added to your delivery profile.</div>
            <Link href="/" className="mt-5 block text-center text-[10px] font-semibold text-[#8e8aa0] transition hover:text-[#6449e8]">← Back to delivery home</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
