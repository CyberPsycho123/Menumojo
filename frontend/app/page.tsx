import Link from "next/link";
import type { Metadata } from "next";
import type { JSX } from "react";
import FoodSceneLoader from "./components/FoodSceneLoader";
import { canonicalUrl } from "./config/site";

export const metadata: Metadata = {
  title: "MenuMojo | Find Your Next Favorite",
  description:
    "Discover neighborhood restaurants, explore local menus, and find your next favorite meal with MenuMojo.",
  alternates: {
    ...(canonicalUrl("/") ? { canonical: canonicalUrl("/") } : {}),
  },
};

export default function LandingPage(): JSX.Element {
  return (
    <main className="min-h-screen overflow-hidden bg-[#17151c] text-[#f8f4e9]">
      <header className="absolute inset-x-0 top-0 z-20 mx-auto flex w-full max-w-[1440px] items-center justify-between px-5 py-5 text-white sm:px-9 sm:py-7 lg:px-14">
        <Link href="/" aria-label="MenuMojo home" className="group inline-flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#facb9c]">
          <span className="grid size-10 place-items-center rounded-[14px] bg-[#d7fb64] text-lg font-bold text-[#181820] shadow-[0_8px_30px_-8px_rgba(215,251,100,.8)] transition-transform group-hover:-rotate-6">m</span>
          <span className="text-[19px] font-bold tracking-[-.07em]">Menu<span className="text-[#d7fb64]">Mojo</span></span>
        </Link>
        <nav className="flex items-center gap-3 sm:gap-7">
          <Link href="/home" className="hidden text-xs font-medium text-white/70 transition hover:text-white sm:block">Discover food</Link>
          <a href={process.env.NEXT_PUBLIC_RESTAURANT_URL} className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/20 bg-white/[.08] px-3.5 text-[11px] font-semibold text-white shadow-[0_8px_30px_-18px_rgba(0,0,0,.8)] backdrop-blur-xl transition hover:border-[#d7fb64]/60 hover:bg-white/[.13] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#d7fb64] sm:px-5 sm:text-xs">For restaurants <span aria-hidden="true" className="text-[#d7fb64]">↗</span></a>
        </nav>
      </header>

      <section
        className="relative isolate min-h-[100svh] overflow-hidden bg-[#17151c] bg-cover bg-center text-white sm:min-h-[900px] lg:min-h-[100svh]"
        style={{ backgroundImage: 'url("/food.webp")' }}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20 bg-[#15121c]/65" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20 bg-[linear-gradient(90deg,rgba(20,18,28,.95)_0%,rgba(20,18,28,.78)_40%,rgba(20,18,28,.35)_100%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-36 top-10 -z-10 size-[600px] rounded-full bg-[#ff674d]/20 blur-[130px] sm:size-[760px]" />
        <div aria-hidden="true" className="pointer-events-none absolute -left-56 bottom-[-18rem] -z-10 size-[550px] rounded-full bg-[#8866ff]/20 blur-[120px]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-[.08] [background-image:linear-gradient(rgba(255,255,255,.22)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.22)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:linear-gradient(to_bottom,black,transparent_80%)]" />

        <div className="relative mx-auto grid min-h-[100svh] max-w-[1600px] items-center px-5 pb-16 pt-28 sm:min-h-[900px] sm:px-9 sm:pb-20 sm:pt-32 lg:min-h-[100svh] lg:grid-cols-[.86fr_1.14fr] lg:px-14 lg:pt-24">
          <div className="relative z-10 max-w-[660px] pb-8 lg:pb-0">
            <span className="landing-kicker inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[.06] px-3.5 py-2 text-[9px] font-bold tracking-[.2em] text-white/75 backdrop-blur-md sm:text-[10px]">
              <span className="size-1.5 rounded-full bg-[#d7fb64] shadow-[0_0_12px_#d7fb64]" />
              LOCAL FLAVOR, FULL VOLUME
            </span>
            <h1 className="landing-title mt-7 max-w-[680px] text-[clamp(3.5rem,9vw,7.5rem)] font-semibold leading-[.86] tracking-[-.085em]">
              Follow your
              <span className="mt-2 block font-serif font-medium italic tracking-[-.08em] text-[#d7fb64]">appetite.</span>
            </h1>
            <p className="landing-copy mt-7 max-w-[440px] text-sm leading-7 text-white/65 sm:mt-8 sm:text-base sm:leading-8">
              Good things are cooking around the corner. Find the local tables,
              signature bites, and little food obsessions waiting to be yours.
            </p>
            <div className="landing-actions mt-8 flex flex-col gap-3 sm:mt-10 sm:gap-3.5 xl:flex-row">
              <Link href="/home" className="group inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-[#d7fb64] px-5 text-sm font-bold text-[#17151c] shadow-[0_12px_32px_-14px_rgba(215,251,100,.65)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#e5ff91] hover:shadow-[0_16px_38px_-12px_rgba(215,251,100,.55)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white active:translate-y-0 xl:w-auto xl:px-7">
                Explore the menu <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-[#17151c]/10 text-base transition-transform group-hover:translate-x-0.5">↗</span>
              </Link>
              <a href={process.env.NEXT_PUBLIC_RESTAURANT_URL} className="group inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-full border border-white/20 bg-[#211d2a]/55 px-5 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,.10),0_12px_32px_-20px_rgba(0,0,0,.9)] backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:border-[#ff765e]/65 hover:bg-[#292331]/80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white active:translate-y-0 xl:w-auto xl:px-6">
                Start a restaurant business <span aria-hidden="true" className="grid size-7 place-items-center rounded-full border border-[#ff765e]/35 bg-[#ff765e]/10 text-[#ff927e] transition-transform group-hover:translate-x-0.5">↗</span>
              </a>
            </div>
            <div className="landing-footnote mt-9 flex items-center gap-3 text-[10px] tracking-[.1em] text-white/40 sm:mt-12">
              <span className="h-px w-9 bg-[#ff674d]/80" />
              MADE FOR THE NEXT THING YOU CRAVE
            </div>
          </div>

          <div className="landing-scene-wrap relative mx-auto -mt-8 aspect-square w-full max-w-[680px] lg:-mr-12 lg:mt-0 lg:max-w-[900px]">
            <div aria-hidden="true" className="absolute inset-[8%] rounded-full border border-white/[.08]" />
            <div aria-hidden="true" className="absolute inset-[18%] rounded-full border border-dashed border-white/[.08]" />
            <FoodSceneLoader />
            <div className="absolute left-[2%] top-[22%] hidden rounded-2xl border border-white/10 bg-[#302a24]/75 px-4 py-3 shadow-2xl backdrop-blur-xl sm:block landing-float-card">
              <p className="text-[8px] font-bold tracking-[.18em] text-white/45">TODAY&apos;S MOOD</p>
              <p className="mt-1.5 text-xs font-semibold text-white">A little saucy</p>
            </div>
            <div className="absolute bottom-[14%] right-[0%] hidden rounded-2xl border border-white/10 bg-[#302a24]/75 px-4 py-3 shadow-2xl backdrop-blur-xl sm:block landing-float-card landing-float-card--delay">
              <p className="text-[8px] font-bold tracking-[.18em] text-white/45">THE GOOD STUFF</p>
              <p className="mt-1.5 flex items-center gap-2 text-xs font-semibold text-white"><span className="text-[#f3bb73]">★★★★★</span> 5-star cravings
              </p>
            </div>
            <span aria-hidden="true" className="absolute right-[15%] top-[12%] size-2 rounded-full bg-[#ff674d] shadow-[0_0_24px_6px_rgba(255,103,77,.55)]" />
            <span aria-hidden="true" className="absolute bottom-[25%] left-[11%] size-1.5 rounded-full bg-[#d7fb64] shadow-[0_0_18px_5px_rgba(215,251,100,.45)]" />
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 border-t border-white/[.08]">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-4 text-[9px] font-medium tracking-[.16em] text-white/35 sm:px-9 sm:py-5 sm:text-[10px] lg:px-14">
            <span>YOUR NEIGHBORHOOD, SERVED WITH A SIDE OF JOY</span>
            <Link href="/home" className="group inline-flex items-center gap-2 transition hover:text-white/75">EXPLORE LOCAL FAVORITES <span className="text-[#d7fb64] transition-transform group-hover:translate-x-1">↗</span></Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-[#17151c] px-5 py-6 text-[11px] text-white/45 sm:px-9 lg:px-14">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="font-semibold text-white/85">MenuMojo <span className="font-normal text-white/45">· Good food, good mood.</span></span>
          <span>Made for people who love a good bite.</span>
        </div>
      </footer>
    </main>
  );
}
