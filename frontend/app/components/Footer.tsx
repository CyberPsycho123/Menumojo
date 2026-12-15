import Link from "next/link";
import type { JSX } from "react";


export default function Footer(): JSX.Element {
  return (
    <footer className="bg-[#29251f] text-white">
      <div className="mx-auto max-w-7xl px-4 pb-6 pt-12 sm:px-6 sm:pt-14 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-[minmax(0,1.5fr)_repeat(2,minmax(130px,0.65fr))] sm:gap-8 lg:gap-12">
          <div className="max-w-sm">
            <Link
              href="/"
              aria-label="MenuMojo home"
              className="group inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4bc8e]"
            >
              <span className="flex size-10 items-center justify-center rounded-[14px] bg-[#df6044] text-white transition-transform duration-200 group-hover:-rotate-3 group-hover:scale-105">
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
              <span className="text-xl font-extrabold tracking-[-0.055em]">
                Menu<span className="text-[#f18a6e]">Mojo</span>
              </span>
            </Link>
            <p className="mt-4 max-w-[290px] text-sm leading-6 text-white/60">
              Good food, good mood. Find the local favorites that make your
              day a little better.
            </p>
          </div>


        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-5 text-xs text-white/50 sm:mt-12 sm:flex-row sm:items-center sm:justify-between">
          <p>© MenuMojo. Good food, good mood.</p>
          <p>Made for people who love a good bite.</p>
        </div>
      </div>
    </footer>
  );
}