"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type JSX } from "react";
import { account } from "../config/appwriteconfig";
import Link from "next/link";
import { readAuthResponse } from "../config/authResponse";
import { backendConfig } from "../config/connection";
import { AppwriteException } from "appwrite";

type VerifyProps = {
  userId: string;
  tokenId: string;
  route: "login" | "create";
  fields: Record<string, unknown>;
  onCancel: () => void;
};

export default function Verify({ userId, tokenId: initialTokenId, route, fields, onCancel }: VerifyProps): JSX.Element {
  const [verificationCode, setVerificationCode] = useState<string>("");
  const [message, setMessage] = useState("");
  const [isNotice, setIsNotice] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const router = useRouter();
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
      const response = await fetch(`${backendConfig.server}/userauth/${route === "login" ? "authenticated" : "create"}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      const data = await readAuthResponse(response, route);
      if (!response.ok || !data.success) throw new Error(data.message ?? "Unable to complete your account request.");
      router.replace(route === "login" ? "/home" : "/");
    }
    catch (error) {
      setMessage(error instanceof Error ? error.message : "Verification failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="fixed inset-0 z-50 isolate flex h-dvh w-full items-center justify-center overflow-hidden bg-[#f3f0e9] px-3 py-3 text-[#29251f] sm:px-5 sm:py-4">
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 -top-44 size-[34rem] rounded-full bg-[#edc7ae]/45 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -right-36 size-[36rem] rounded-full bg-[#dce3d5]/70 blur-3xl" />

      <section className="relative grid h-full max-h-[680px] min-h-0 w-full max-w-[1000px] grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-[24px] border border-white/80 bg-[#fffefa] shadow-[0_28px_80px_-42px_rgba(54,44,31,.38)] sm:rounded-[30px] md:grid-cols-[.88fr_1.12fr] md:grid-rows-1">
        <aside className="relative isolate flex min-h-0 flex-row items-center justify-between overflow-hidden bg-[#29251f] px-4 py-3 text-white sm:px-6 sm:py-4 md:flex-col md:items-stretch md:justify-between md:p-8 lg:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-30 [background-image:radial-gradient(#ffffff_0.65px,transparent_0.65px)] [background-size:17px_17px]" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 -z-10 size-[360px] rounded-full border border-white/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-28 -z-10 size-[380px] rounded-full bg-[#cf694b]/25 blur-3xl" />

          <Link href="/" className="relative inline-flex w-fit items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#f0a48a]">
            <span className="grid size-11 place-items-center rounded-[15px] bg-[#d96849] text-white shadow-[0_9px_26px_-9px_rgba(217,104,73,.8)]">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-[22px]" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"><path d="M5 4v6a3 3 0 0 0 6 0V4M8 4v16m8-16v16m0-16c2.2 2 3 4.1 3 6.3H16" /></svg>
            </span>
            <span><b className="block text-base tracking-[-.03em]">MenuMojo</b><small className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[.2em] text-white/45">Good food, good mood</small></span>
          </Link>

          <div className="relative ml-3 min-w-0 text-right md:ml-0 md:mt-8 md:max-w-sm md:text-left">
            <span className="text-[9px] font-semibold uppercase tracking-[.14em] text-white/55 md:hidden">Email verification</span>
            <p className="hidden text-[10px] font-bold uppercase tracking-[.22em] text-[#eea48c] md:block">A little account security</p>
            <h1 className="hidden md:mt-3 md:block md:text-4xl md:font-semibold md:leading-[1.03] md:tracking-[-.065em] lg:text-[46px]">You&apos;re one step <span className="font-serif font-medium italic text-[#f3a286]">closer.</span></h1>
            <p className="hidden md:mt-4 md:block md:max-w-xs md:text-sm md:leading-6 md:text-white/60">Confirm it&apos;s you, and get back to discovering the good stuff around your neighborhood.</p>
          </div>

          <div className="relative mt-6 hidden items-center gap-3 border-t border-white/10 pt-4 text-[10px] text-white/45 md:flex">
            <span className="grid size-8 place-items-center rounded-full border border-white/10 bg-white/5 text-[#f3a286]">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.7"><path d="M12 3.5 19 6v5.2c0 4.2-2.8 7.7-7 9.3-4.2-1.6-7-5.1-7-9.3V6l7-2.5Z" /><path d="m9 12 2 2 4-4" /></svg>
            </span>
            Your code keeps your account yours.
          </div>
        </aside>

        <div className="flex min-h-0 items-center overflow-hidden px-5 py-3 sm:px-8 md:px-8 md:py-4 lg:px-12">
          <div className="mx-auto w-full max-w-[410px]">
            <div className="mb-3 grid size-10 place-items-center rounded-[14px] border border-[#f0ded5] bg-[#fff4ef] text-[#c65e43] sm:mb-4 sm:size-11">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6"><rect x="3.5" y="5" width="17" height="14" rx="3" /><path d="m5 7 7 5 7-5" /></svg>
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c7654a]">Check your inbox</p>
            <h2 className="mt-1 text-[26px] font-semibold tracking-[-.06em] sm:text-3xl">Verify your email</h2>
            <p className="mt-1 text-xs leading-5 text-[#81786d] sm:text-sm">We sent a one-time code to</p>
            <p className="mt-1 max-w-full truncate rounded-lg border border-[#eee9e1] bg-[#faf8f3] px-3 py-2 text-xs font-semibold text-[#514a40] sm:text-sm">{String(fields.email ?? "your email")}</p>

            <form onSubmit={handleSubmit} className="mt-4 sm:mt-5">
              <label htmlFor="verification-code" className="mb-2 block text-xs font-semibold text-[#514a40]">Verification code</label>
              <input
                id="verification-code"
                name="verificationCode"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={verificationCode}
                onChange={(event) => setVerificationCode(event.target.value)}
                placeholder="Enter your code"
                className="h-[50px] w-full rounded-xl border border-[#e7dfd4] bg-[#fffefa] px-4 text-center text-lg font-semibold tracking-[.16em] text-[#29251f] outline-none transition placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-[#aaa196] focus:border-[#d96849]/70 focus:ring-4 focus:ring-[#d96849]/10"
              />
              {message ? <p role={isNotice ? "status" : "alert"} className={`mt-3 rounded-xl border px-4 py-3 text-xs leading-5 ${isNotice ? "border-[#dce9d9] bg-[#f2f6ef] text-[#42674a]" : "border-[#f0d5ce] bg-[#fff6f3] text-[#a74434]"}`}>{message}</p> : null}
              <button type="submit" disabled={isSubmitting} className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#d96849] px-5 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgba(180,78,52,.7)] transition hover:-translate-y-0.5 hover:bg-[#c85b3f] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#d96849]/20 disabled:cursor-wait disabled:opacity-60">
                {isSubmitting ? "Verifying…" : message && !isNotice ? "Try again" : "Verify and continue"}
                {!isSubmitting ? <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7"><path d="M4 10h12m-5-5 5 5-5 5" /></svg> : null}
              </button>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-1 text-[11px] text-[#8d8579]">
                <span>Didn&apos;t get the email?</span>
                <button type="button" onClick={() => void resendCode()} disabled={isSubmitting || isResending} className="font-semibold text-[#b9573d] underline decoration-[#e7b3a5] underline-offset-4 transition hover:text-[#8f3f2c] disabled:cursor-wait disabled:opacity-50">
                  {isResending ? "Sending…" : "Resend code"}
                </button>
              </div>
              <button type="button" onClick={onCancel} disabled={isSubmitting || isResending} className="mt-2 min-h-8 w-full text-[11px] font-medium text-[#999084] transition hover:text-[#514a40] disabled:opacity-50">← Back to {route === "login" ? "sign in" : "sign up"}</button>
            </form>
            <p className="mt-2 hidden border-t border-[#eee9e1] pt-2 text-center text-[10px] leading-4 text-[#a39b90] sm:block">For your security, never share this code with anyone.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
