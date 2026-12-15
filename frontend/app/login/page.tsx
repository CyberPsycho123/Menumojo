"use client";

import { useEffect, useState, type FormEvent } from "react";
import { backendConfig } from "../config/connection";
import { account } from "../config/appwriteconfig";
import { ID } from "appwrite";
import Verify from "../components/verify";
import { useRouter } from "next/navigation";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";

function EyeIcon({ visible }: { visible: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
      <path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.7" />
      {visible ? <path d="m4 4 16 16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /> : null}
    </svg>
  );
}

export default function LoginForm() {
  const router = useRouter();

  useEffect(() => {
    if (!backendConfig.server) {
      return;
    }

    const checkAuth = async () => {
      try {
        const res = await fetch(`${backendConfig.server}/userauth/authenticated`, {
          method: "GET",
          credentials: "include",
        });

        if (res.status === 401) {
          return;
        }

        if (!res.ok) {
          throw new Error(`Failed to check authentication (${res.status})`);
        }

        const data: { success?: boolean; message?: string } = await res.json();
        if (data.success) {
          router.replace("/logout");
        }
      } catch (error) {
        console.error("Error checking authentication:", error);
      }
    };

    void checkAuth();
  }, [router]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingVerification, setPendingVerification] = useState<{ userId: string; tokenId: string; fields: { email: string; password: string } } | null>(null);
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");


    if (!backendConfig.server) {
      setMessage(
        "Backend URL is not configured. Set NEXT_PUBLIC_SERVER_URL in frontend/.env.local, then restart Next.js.",
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch(`${backendConfig.server}/userauth/authenticated`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (!res.headers.get("content-type")?.includes("application/json")) {
        throw new Error(
          "The backend returned a non-JSON response. Check that NEXT_PUBLIC_SERVER_URL points to the running backend.",
        );
      }

      const data: { success?: boolean; message?: string } = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message ?? "Unable to find your account.");
      }

      const fields = { email: email.trim().toLowerCase(), password };
      const logoutResponse = await fetch(`${backendConfig.server}/userauth/deauthenticate`, {
        method: "POST",
        credentials: "include",
      });
      if (!logoutResponse.ok) {
        throw new Error("Unable to prepare your account for verification. Please try again.");
      }
      const token = await account.createEmailToken({ userId: ID.unique(), email: fields.email });
      setPendingVerification({ userId: token.userId, tokenId: token.$id, fields });

    } catch (error: unknown) {
      setMessage(
        error instanceof TypeError
          ? "Unable to reach the backend. Make sure the server is running, then try again."
          : error instanceof Error
            ? error.message
            : "Unable to contact the backend. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (pendingVerification) {
    return <Verify {...pendingVerification} route="login" onCancel={() => setPendingVerification(null)} />;
  }

  return (
    <>
      <Navbar />
      <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#f5f2eb] px-4 py-6 text-[#29251f] sm:px-6 sm:py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 top-[-15rem] size-[34rem] rounded-full bg-[#e8b99a]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-56 -right-32 size-[38rem] rounded-full bg-[#d7ddd0]/60 blur-3xl"
        />

        <div className="relative grid w-full max-w-[1100px] overflow-hidden rounded-[30px] border border-white/80 bg-white shadow-[0_35px_100px_-42px_rgba(54,44,31,0.35)] lg:min-h-[690px] lg:grid-cols-[1.04fr_0.96fr]">
          <section className="relative isolate flex min-h-[470px] flex-col overflow-hidden bg-[#25251f] px-7 pb-7 pt-7 text-white sm:px-10 sm:pb-9 sm:pt-9 lg:min-h-[690px] lg:px-12 lg:pb-11 lg:pt-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 opacity-30 [background-image:radial-gradient(#ffffff_0.7px,transparent_0.7px)] [background-size:18px_18px]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-36 -top-40 -z-10 size-[420px] rounded-full border border-white/[0.08]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-40 -left-28 -z-10 size-[400px] rounded-full bg-[#c75d3e]/25 blur-3xl"
            />

            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-[15px] bg-[#d96849] shadow-[0_9px_26px_-9px_rgba(217,104,73,0.8)]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="size-[22px]"
                >
                  <path
                    d="M5 4v6a3 3 0 0 0 6 0V4M8 4v16m8-16v16m0-16c2.2 2 3 4.1 3 6.3H16"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
              </span>
              <div>
                <p className="text-[17px] font-bold tracking-[-0.04em]">
                  MenuMojo
                </p>
                <p className="mt-0.5 text-[9px] font-semibold tracking-[0.2em] text-white/45">
                  GOOD FOOD, GOOD MOOD
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-9 max-w-md sm:mt-11 lg:mt-14">
              <p className="text-[10px] font-bold tracking-[0.2em] text-[#eea48c]">
                YOUR TABLE IS WAITING
              </p>
              <h1 className="mt-3 text-[34px] font-semibold leading-[1.02] tracking-[-0.065em] sm:text-[42px] lg:text-[48px]">
                Find a little
                <span className="mt-1 block font-serif font-medium italic text-[#f3a286]">
                  delicious.
                </span>
              </h1>
              <p className="mt-4 max-w-[340px] text-[13px] leading-6 text-white/60 sm:text-sm">
                Neighborhood favorites and new cravings are closer than you
                think.
              </p>
            </div>

            <div
              aria-hidden="true"
              className="relative mx-auto mt-2 flex h-[245px] w-full max-w-[430px] items-center justify-center sm:mt-0 sm:h-[300px] lg:absolute lg:bottom-4 lg:left-1/2 lg:mt-0 lg:h-[360px] lg:w-[430px] lg:-translate-x-1/2"
            >
              <div className="absolute left-1/2 top-1/2 size-[245px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#d96849]/20 blur-[55px] sm:size-[300px]" />
              <div
                className="relative size-[230px] transition-transform duration-700 hover:rotate-[-3deg] motion-reduce:transition-none sm:size-[280px] lg:size-[310px]"
                style={{ perspective: "1100px" }}
              >
                <div
                  className="relative size-full"
                  style={{
                    transform: "rotateX(58deg) rotateZ(-34deg)",
                    transformStyle: "preserve-3d",
                  }}
                >
                  <div
                    className="absolute inset-[-8px] rounded-full bg-black/50 blur-xl"
                    style={{ transform: "translateZ(-8px)" }}
                  />
                  <div
                    className="absolute inset-0 rounded-full border border-white/70 bg-gradient-to-br from-white via-[#e5ded2] to-[#b9ae9f] shadow-[inset_-14px_-18px_28px_rgba(71,56,39,0.25),inset_12px_11px_18px_rgba(255,255,255,0.95),0_20px_40px_rgba(0,0,0,0.35)]"
                    style={{ transform: "translateZ(0px)" }}
                  />
                  <div
                    className="absolute inset-[15px] rounded-full border border-[#c7b9a7] bg-gradient-to-br from-[#faf8f3] to-[#dcd3c6] shadow-[inset_0_3px_8px_rgba(72,59,43,0.16)]"
                    style={{ transform: "translateZ(9px)" }}
                  />
                  <div
                    className="absolute inset-[35px] overflow-hidden rounded-full border-[7px] border-[#f2eee6] bg-[radial-gradient(ellipse_at_35%_27%,#798b50_0_9%,transparent_10%),radial-gradient(ellipse_at_67%_35%,#d96849_0_13%,transparent_14%),radial-gradient(ellipse_at_38%_68%,#d7ad62_0_14%,transparent_15%),radial-gradient(ellipse_at_69%_70%,#899666_0_10%,transparent_11%),radial-gradient(ellipse_at_50%_48%,#e7d5b6_0_37%,#bd936c_70%)] shadow-[inset_0_5px_13px_rgba(64,43,25,0.24),0_2px_8px_rgba(52,42,30,0.22)]"
                    style={{ transform: "translateZ(18px)" }}
                  >
                    <div className="absolute left-[24%] top-[35%] size-[23%] rounded-full bg-[#d96849] shadow-[inset_-4px_-5px_7px_rgba(80,34,21,0.25)]" />
                    <div className="absolute right-[20%] top-[22%] size-[17%] rounded-full bg-[#7e8d55] shadow-[inset_-3px_-4px_6px_rgba(35,47,24,0.3)]" />
                    <div className="absolute bottom-[18%] left-[36%] size-[19%] rounded-full bg-[#e6bd70] shadow-[inset_-4px_-5px_7px_rgba(94,59,21,0.22)]" />
                    <div className="absolute bottom-[30%] right-[21%] size-[14%] rounded-full bg-[#d96849] shadow-[inset_-3px_-4px_6px_rgba(80,34,21,0.25)]" />
                    <div className="absolute left-[17%] top-[61%] size-[12%] rounded-full bg-[#aab185] shadow-[inset_-2px_-3px_5px_rgba(35,47,24,0.3)]" />
                  </div>
                  <div
                    className="absolute left-[47%] top-[47%] size-[9%] rounded-full bg-[#f6e8ca] shadow-[0_0_12px_5px_rgba(246,232,202,0.5)]"
                    style={{ transform: "translateZ(27px)" }}
                  />
                </div>
              </div>
              <div className="absolute bottom-4 right-1 rounded-2xl border border-white/15 bg-white/[0.09] px-4 py-3 shadow-[0_16px_34px_rgba(0,0,0,0.2)] backdrop-blur-md sm:bottom-7 sm:right-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-xl bg-[#d96849] text-sm">
                    ✦
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold text-white">
                      Made for good taste
                    </p>
                    <p className="mt-0.5 text-[9px] text-white/50">
                      The best bites, nearby
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="flex items-center justify-center bg-[#fffdf9] px-6 py-11 sm:px-12 sm:py-14 lg:px-[68px]">
            <div className="w-full max-w-[380px]">
              <div className="mb-9">
                <p className="text-[10px] font-bold tracking-[0.19em] text-[#cf6245]">
                  A SEAT WITH YOUR NAME ON IT
                </p>
                <h2 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.06em] sm:text-[40px]">
                  Welcome back
                </h2>
                <p className="mt-3 text-sm leading-6 text-[#82796f]">
                  Enter your email and password to continue your MenuMojo journey.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2.5 block text-[12px] font-semibold text-[#39342e]"
                  >
                    Email address
                  </label>
                  <div className="group relative">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-[#a69c90] transition-colors group-focus-within:text-[#cf6245]"
                    >
                      <path
                        d="m3.75 6.75 7.19 5.39a1.75 1.75 0 0 0 2.12 0l7.19-5.39M5.5 4.75h13A2.75 2.75 0 0 1 21.25 7.5v9a2.75 2.75 0 0 1-2.75 2.75h-13a2.75 2.75 0 0 1-2.75-2.75v-9A2.75 2.75 0 0 1 5.5 4.75Z"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.6"
                      />
                    </svg>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="email"
                      autoCapitalize="none"
                      inputMode="email"
                      required
                      className="h-[58px] w-full rounded-[15px] border border-[#e9e3da] bg-white pl-12 pr-4 text-sm text-[#29251f] shadow-[0_3px_12px_rgba(50,41,30,0.03),inset_0_1px_2px_rgba(50,41,30,0.02)] outline-none transition duration-200 placeholder:text-[#b5aca0] hover:border-[#d8cfc3] focus:border-[#cf6245] focus:shadow-[0_0_0_4px_rgba(207,98,69,0.10),0_6px_18px_rgba(50,41,30,0.06)]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="mb-2.5 block text-[12px] font-semibold text-[#39342e]">Password</label>
                  <div className="relative">
                    <input id="password" name="password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required className="h-[58px] w-full rounded-[15px] border border-[#e9e3da] bg-white px-4 pr-14 text-sm outline-none focus:border-[#cf6245] focus:ring-4 focus:ring-[#cf6245]/10" />
                    <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute inset-y-0 right-3 rounded-md px-2 text-[#82796f] hover:text-[#cf6245] focus-visible:outline-2 focus-visible:outline-[#cf6245]">
                      <EyeIcon visible={showPassword} />
                    </button>
                  </div>
                </div>

                {message && (
                  <p
                    aria-live="polite"
                    className="rounded-xl border border-[#f1d7ce] bg-[#fff7f4] px-4 py-3 text-sm leading-6 text-[#8d422f]"
                    role="status"
                  >
                    {message}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="group flex h-[58px] w-full items-center justify-center gap-2 rounded-[15px] bg-[#cf6245] px-5 text-sm font-bold text-white shadow-[0_13px_24px_-12px_rgba(177,70,44,0.75),inset_0_1px_0_rgba(255,255,255,0.2)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#bd5337] hover:shadow-[0_17px_28px_-12px_rgba(177,70,44,0.8),inset_0_1px_0_rgba(255,255,255,0.2)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70 motion-reduce:transition-none"
                >
                  {isSubmitting ? "Signing in..." : "Sign in"}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                  >
                    <path
                      d="M4.25 10h11.5m-4.5-4.5 4.5 4.5-4.5 4.5"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.7"
                    />
                  </svg>
                </button>
              </form>

              <div className="mt-8 flex items-center gap-3 text-[10px] font-medium tracking-[0.04em] text-[#a49a8e]">
                <span className="h-px flex-1 bg-[#eee8df]" />
                GOOD FOOD IS JUST AROUND THE CORNER
                <span className="h-px flex-1 bg-[#eee8df]" />
              </div>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
