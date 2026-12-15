"use client";

import { useState, type FormEvent, type JSX } from "react";
import { account } from "../config/appwriteconfig";
import Link from "next/link";
import { backendConfig } from "../config/connection";
import { AppwriteException } from "appwrite";
import type { DeliveryOrder, DeliveryPerson } from "./DeliverySessionProvider";

type VerifyProps = {
  userId: string;
  tokenId: string;
  fields: { email: string };
  onCancel: () => void;
  onVerified: (result: { person: DeliveryPerson; orders: DeliveryOrder[] }) => void;
};

type DeliveryResponse = {
  success?: boolean;
  message?: string;
  person?: DeliveryPerson;
  orders?: DeliveryOrder[];
};

export default function Verify({ userId, tokenId: initialTokenId, fields, onCancel, onVerified }: VerifyProps): JSX.Element {
  const [verificationCode, setVerificationCode] = useState<string>("");
  const [message, setMessage] = useState("");
  const [isNotice, setIsNotice] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [tokenId, setTokenId] = useState(initialTokenId);

  async function resendCode(): Promise<void> {
    setMessage("");
    setIsNotice(false);
    setIsResending(true);
    try {
      if (!userId || typeof fields.email !== "string") {
        throw new Error("This verification link is incomplete. Please restart signup.");
      }
      const freshToken = await account.createEmailToken({ userId, email: fields.email });
      setTokenId(freshToken.$id);
      setVerificationCode("");
      setMessage("A new OTP has been sent. Enter the latest code to continue.");
      setIsNotice(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to resend the code. Please try again.");
    } finally {
      setIsResending(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setMessage("");
    setIsNotice(false);
    setIsSubmitting(true);
    try {
      if (!userId) throw new Error("This verification session has expired. Please try again.");
      let activeUser = await account.get().catch(() => null);
      if (activeUser && activeUser.$id !== userId) {
        await account.deleteSession("current");
        activeUser = null;
      }

      let isVerified = Boolean(activeUser);
      if (!isVerified) {
        let session;
        try {
          session = await account.createSession({ tokenId, secret: verificationCode.trim() });
        } catch (verificationError) {
          if (!(verificationError instanceof AppwriteException) || verificationError.type !== "user_invalid_token") {
            throw verificationError;
          }
          if (tokenId !== userId) {
            try {
              // Older Appwrite servers accept the account ID where newer versions expect token.$id.
              session = await account.createSession({ tokenId: userId, secret: verificationCode.trim() });
            } catch (legacyVerificationError) {
              if (!(legacyVerificationError instanceof AppwriteException) || legacyVerificationError.type !== "user_invalid_token") {
                throw legacyVerificationError;
              }
            }
          }

          if (!session) {
            setMessage("That code didn’t match. Check it and try again; we haven’t requested a new OTP.");
            return;
          }
        }
        isVerified = Boolean(session);
      }

      if (!isVerified) {
        throw new Error("We couldn’t verify that code. Check it and try again.");
      }
      if (!backendConfig.server) throw new Error("Delivery service is not configured. Please try again later.");
      const appwriteJwt = await account.createJWT();
      const completion = await fetch(`${backendConfig.server}/deliveryauth/complete`, {
        method: "POST",
        headers: { "X-Appwrite-JWT": appwriteJwt.jwt },
        credentials: "include",
        cache: "no-store",
      });
      const completionData: { success?: boolean; message?: string } = await completion.json();
      if (!completion.ok || !completionData.success) {
        throw new Error(completionData.message ?? "Unable to complete email verification.");
      }

      const response = await fetch(`${backendConfig.server}/deliveryauth/session`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      const data: DeliveryResponse = await response.json();
      if (!response.ok || !data.success || !data.person || !Array.isArray(data.orders)) {
        throw new Error(data.message ?? "Unable to load your delivery assignments.");
      }
      onVerified({ person: data.person, orders: data.orders });
    }
    catch (error) {
      setMessage(error instanceof Error ? error.message : "Verification failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#f2efff] px-4 py-10 text-[#20174b] sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 -top-48 size-[34rem] rounded-full bg-[#c9bfff]/40 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -right-36 size-[34rem] rounded-full bg-[#dcff63]/25 blur-3xl" />

      <section className="relative w-full max-w-[520px] overflow-hidden rounded-[30px] border border-white/80 bg-[#fffefa] px-6 py-8 shadow-[0_32px_90px_-45px_rgba(45,31,100,.38)] sm:px-12 sm:py-12">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 size-56 rounded-full border border-[#e4dff8]" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 size-40 rounded-full border border-[#e4dff8]" />

        <Link href="/" className="relative inline-flex items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#806be9]">
          <span className="grid size-11 place-items-center rounded-[15px] bg-[#20174b] text-white shadow-[0_5px_15px_-6px_rgba(100,73,232,.55)]">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-[22px]" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"><path d="M5 4v6a3 3 0 0 0 6 0V4M8 4v16m8-16v16m0-16c2.2 2 3 4.1 3 6.3H16" /></svg>
          </span>
          <span><b className="block text-base tracking-[-.03em]">menumojo</b><small className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[.2em] text-[#9691aa]">Delivery crew</small></span>
        </Link>

        <div className="relative mt-12 sm:mt-14">
          <div className="mb-7 grid size-[58px] place-items-center rounded-[19px] border border-[#e4dff8] bg-[#f0edfc] text-[#6449e8]">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.55"><path d="M12 3.5 19 6v5.2c0 4.2-2.8 7.7-7 9.3-4.2-1.6-7-5.1-7-9.3V6l7-2.5Z" /><path d="m9 12 2 2 4-4" /></svg>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-6 text-[#858098]">Enter the one-time code sent to <strong className="font-semibold text-[#5f5878]">{fields.email}</strong>.</p>
          <form onSubmit={handleSubmit} className="mt-8">
            <label htmlFor="verification-code" className="mb-2 block text-xs font-semibold text-[#5f5878]">Verification code</label>
            <input
              id="verification-code"
              name="verificationCode"
              type="text"
              autoComplete="one-time-code"
              required
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              placeholder="Enter verification code"
              className="h-[52px] w-full rounded-xl border border-[#e2def0] bg-[#faf9ff] px-4 text-sm text-[#20174b] outline-none transition placeholder:text-[#aeb8ae] focus:border-[#806be9] focus:ring-4 focus:ring-[#6449e8]/10"
            />
            {message ? <p role={isNotice ? "status" : "alert"} className={`mt-3 rounded-xl border px-4 py-3 text-xs leading-5 ${isNotice ? "border-[#d4cfff] bg-[#f0edfc] text-[#6449e8]" : "border-[#f0d5ce] bg-[#fff6f3] text-[#a74434]"}`}>{message}</p> : null}
            <button type="submit" disabled={isSubmitting} className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#20174b] px-5 text-sm font-semibold text-white shadow-[0_9px_22px_-12px_rgba(56,89,67,.8)] transition hover:-translate-y-0.5 hover:bg-[#372b72] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#806be9]/25 disabled:cursor-wait disabled:opacity-60">
              {isSubmitting ? "Verifying…" : message ? "Try again" : "Submit"}
            </button>
            <button type="button" onClick={() => void resendCode()} disabled={isSubmitting || isResending} className="mt-3 min-h-10 w-full text-xs font-semibold text-[#6449e8] underline decoration-[#c9bfff] underline-offset-4 hover:text-[#372b72] disabled:cursor-wait disabled:opacity-50">
              {isResending ? "Sending a new code…" : "Resend code"}
            </button>
            <button type="button" onClick={onCancel} disabled={isSubmitting || isResending} className="mt-2 min-h-10 w-full text-xs font-medium text-[#89958b] hover:text-[#6449e8] disabled:opacity-50">Back to sign in</button>
          </form>
        </div>
      </section>
    </main>
  );
}

