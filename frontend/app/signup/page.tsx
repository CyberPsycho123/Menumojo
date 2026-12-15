import type { Metadata } from "next";
import type { JSX } from "react";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import ProfileSignupForm from "../components/ProfileSignupForm";

export const metadata: Metadata = {
  title: "Sign Up",
  description:
    "Create your MenuMojo profile and find your next neighborhood favorite.",
};



export default function SignupPage(): JSX.Element {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#fffdf9] px-4 py-10 text-[#29251f] sm:px-6 sm:py-14 lg:py-16">
        <div className="mx-auto grid max-w-6xl overflow-hidden rounded-[30px] border border-[#eee9e1] bg-white shadow-[0_28px_90px_-48px_rgba(47,39,30,0.38)] lg:grid-cols-[0.88fr_1.12fr]">
          <section className="relative isolate flex min-h-[300px] flex-col justify-between overflow-hidden bg-[#29251f] p-7 text-white sm:p-10 lg:min-h-full lg:p-12">
            <div
              aria-hidden="true"
              className="absolute -right-28 -top-32 -z-10 size-[390px] rounded-full border border-white/10"
            />
            <div
              aria-hidden="true"
              className="absolute -right-10 -top-14 -z-10 size-[270px] rounded-full border border-white/10"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-36 -left-20 -z-10 size-[320px] rounded-full bg-[#df6044]/25 blur-3xl"
            />

            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10px] font-bold tracking-[0.16em] text-[#f5b09f]">
                <span aria-hidden="true">✦</span>
                A LITTLE MORE YOU
              </span>
              <h1 className="mt-7 max-w-md text-4xl font-semibold leading-[1.04] tracking-[-0.06em] sm:text-5xl">
                Good food feels
                <span className="mt-1 block font-serif font-medium italic text-[#f29a83]">
                  closer here.
                </span>
              </h1>
              <p className="mt-5 max-w-sm text-sm leading-7 text-white/65">
                Tell us a little about yourself and we&apos;ll make finding your
                next neighborhood favorite feel effortless.
              </p>
            </div>

            <div className="mt-12 flex items-center gap-3 border-t border-white/10 pt-5">
              <span className="flex size-10 items-center justify-center rounded-[14px] bg-[#df6044] text-white">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="size-[21px]"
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
                <p className="text-sm font-bold tracking-[-0.03em]">MenuMojo</p>
                <p className="mt-0.5 text-[9px] font-semibold tracking-[0.17em] text-white/45">
                  GOOD FOOD, GOOD MOOD
                </p>
              </div>
            </div>
          </section>

          <section className="p-6 sm:p-9 lg:p-12">
            <div className="mb-7">
              <p className="text-[10px] font-bold tracking-[0.17em] text-[#df6044]">
                YOUR PROFILE
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.055em] sm:text-[38px]">
                Create your account
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#81786d]">
                Add your contact and delivery details to get started.
              </p>
            </div>
            <ProfileSignupForm />
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}