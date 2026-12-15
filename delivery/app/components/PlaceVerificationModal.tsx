"use client";

import { AppwriteException } from "appwrite";
import { useState, type FormEvent, type JSX } from "react";
import { account } from "../config/appwriteconfig";
import { backendConfig } from "../config/connection";

type PlaceVerificationModalProps = {
  email: string;
  userId: string;
  tokenId: string;
  orderId: string;
  onClose: () => void;
  onPlaced: (orderId: string) => void;
};

export default function PlaceVerificationModal({ email, userId, tokenId: initialTokenId, orderId, onClose, onPlaced }: PlaceVerificationModalProps): JSX.Element {
  const [tokenId, setTokenId] = useState(initialTokenId);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [isNotice, setIsNotice] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [isOtpVerified, setIsOtpVerified] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setMessage("");
    setIsNotice(false);
    setIsSubmitting(true);

    try {
      const activeUser = await account.get().catch(() => null);
      if (activeUser) await account.deleteSession("current");

      let session;
      try {
        session = await account.createSession({ tokenId, secret: code.trim() });
      } catch (verificationError) {
        if (!(verificationError instanceof AppwriteException) || verificationError.type !== "user_invalid_token") {
          throw verificationError;
        }
        if (tokenId !== userId) {
          try {
            session = await account.createSession({ tokenId: userId, secret: code.trim() });
          } catch (legacyError) {
            if (!(legacyError instanceof AppwriteException) || legacyError.type !== "user_invalid_token") throw legacyError;
          }
        }
      }

      if (!session) {
        setMessage("That code didn’t match. Check it and try again.");
        return;
      }
      setIsOtpVerified(true);
      await placeOrder();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not verify the code. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function placeOrder(): Promise<void> {
    setMessage("");
    setIsNotice(false);
    setIsSubmitting(true);
    try {
      if (!backendConfig.server) throw new Error("Delivery service is not configured.");
      const response = await fetch(`${backendConfig.server}/deliveryauth/orders/${encodeURIComponent(orderId)}/place`, {
        method: "POST",
        headers: { "X-Delivery-Action": "place" },
        credentials: "include",
        cache: "no-store",
      });
      const data: { success?: boolean; message?: string; order?: { _id?: string; status?: string } } = await response.json();
      if (!response.ok || !data.success || data.order?.status !== "Delivered") {
        throw new Error(data.message ?? "Unable to mark this order as delivered.");
      }
      onPlaced(orderId);
      setIsVerified(true);
      setMessage("Order marked as delivered.");
      setIsNotice(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to update this delivery right now.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function resendCode(): Promise<void> {
    setMessage("");
    setIsNotice(false);
    setIsResending(true);
    try {
      const token = await account.createEmailToken({ userId, email });
      setTokenId(token.$id);
      setCode("");
      setMessage("A new code was sent. Enter the latest code to continue.");
      setIsNotice(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not send a new code.");
    } finally {
      setIsResending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#17122c]/55 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="place-verification-title" className="relative w-full max-w-md rounded-[28px] border border-white/80 bg-[#fffefa] p-6 text-[#20174b] shadow-[0_30px_90px_-35px_rgba(22,14,55,.65)] sm:p-8">
        <button type="button" onClick={onClose} aria-label="Close verification" className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-[#f2efff] text-lg text-[#766d93] transition hover:bg-[#e7e1fb]">×</button>
        <span className="grid size-12 place-items-center rounded-[16px] bg-[#ede9ff] text-[#6449e8]"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></svg></span>
        <p className="mt-5 text-[9px] font-extrabold uppercase tracking-[.18em] text-[#8f83c1]">Confirm this step · #{orderId.slice(-8).toUpperCase()}</p>
        <h2 id="place-verification-title" className="mt-2 text-2xl font-black tracking-[-.06em]">Enter your verification code</h2>
        <p className="mt-2 text-sm leading-6 text-[#858098]">We sent a one-time code to <strong className="font-semibold text-[#514b66]">{email}</strong>.</p>

        {isVerified ? (
          <>
            <p role="status" className="mt-5 rounded-xl border border-[#d8e9b0] bg-[#f4fadf] px-4 py-3 text-sm text-[#526b25]">{message}</p>
            <button type="button" onClick={onClose} className="mt-5 min-h-12 w-full rounded-xl bg-[#20174b] px-4 text-sm font-bold text-white transition hover:bg-[#372b72]">Done</button>
          </>
        ) : isOtpVerified ? (
          <>
            {message ? <p role="alert" className="mt-5 rounded-xl border border-[#f0d5ce] bg-[#fff6f3] px-4 py-3 text-xs leading-5 text-[#a74434]">{message}</p> : <p role="status" className="mt-5 rounded-xl border border-[#d4cfff] bg-[#f0edfc] px-4 py-3 text-sm text-[#6449e8]">Code verified. Updating the order…</p>}
            <button type="button" onClick={() => void placeOrder()} disabled={isSubmitting} className="mt-4 min-h-12 w-full rounded-xl bg-[#20174b] px-4 text-sm font-bold text-white transition hover:bg-[#372b72] disabled:cursor-wait disabled:opacity-60">{isSubmitting ? "Updating order…" : "Retry update"}</button>
          </>
        ) : (
          <form onSubmit={(event) => void handleSubmit(event)} className="mt-6">
            <label htmlFor="place-verification-code" className="mb-2 block text-xs font-semibold text-[#5f5878]">Verification code</label>
            <input id="place-verification-code" name="verificationCode" type="text" inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(event) => setCode(event.target.value)} placeholder="Enter the code from your email" className="h-[52px] w-full rounded-xl border border-[#e2def0] bg-[#faf9ff] px-4 text-sm text-[#20174b] outline-none transition placeholder:text-[#aaa5bb] focus:border-[#806be9] focus:ring-4 focus:ring-[#6449e8]/10" />
            {message ? <p role={isNotice ? "status" : "alert"} className={`mt-3 rounded-xl border px-4 py-3 text-xs leading-5 ${isNotice ? "border-[#d4cfff] bg-[#f0edfc] text-[#6449e8]" : "border-[#f0d5ce] bg-[#fff6f3] text-[#a74434]"}`}>{message}</p> : null}
            <button type="submit" disabled={isSubmitting || isResending} className="mt-4 min-h-12 w-full rounded-xl bg-[#20174b] px-4 text-sm font-bold text-white transition hover:bg-[#372b72] disabled:cursor-wait disabled:opacity-60">{isSubmitting ? "Checking code…" : "Verify code"}</button>
            <button type="button" onClick={() => void resendCode()} disabled={isSubmitting || isResending} className="mt-3 min-h-10 w-full text-xs font-semibold text-[#6449e8] underline decoration-[#c9bfff] underline-offset-4 disabled:opacity-50">{isResending ? "Sending a new code…" : "Resend code"}</button>
          </form>
        )}
      </section>
    </div>
  );
}
