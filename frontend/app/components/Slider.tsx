"use client";

import Link from "next/link";
import { useEffect, useState, type JSX } from "react";

export type SliderSlide = {
  src: string;
  alt: string;
};

type SliderProps = {
  label: string;
  eyebrow: string;
  title: string;
  highlight: string;
  description: string;
  note: string;
};

const slides: SliderSlide[] = [
  {
    src: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1600&q=90",
    alt: "A colorful spread of freshly grilled food ready to share",
  },
  {
    src: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1600&q=90",
    alt: "A bright table of fresh dishes and vegetables",
  },
  {
    src: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=1600&q=90",
    alt: "An Indian thali filled with curries and rice",
  },
  {
    src: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1600&q=90",
    alt: "A fresh grain bowl with greens, vegetables, and avocado",
  },
];

const SLIDE_INTERVAL_MS = 7000;

export default function Slider({
  label,
  eyebrow,
  title,
  highlight,
  description,
  
  note,
}: SliderProps): JSX.Element | null {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  useEffect(() => {
    if (slides.length < 2 || isPaused) {
      return;
    }

    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    if (motionPreference.matches) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [isPaused, slides.length]);

  if (slides.length === 0) {
    return null;
  }

  const changeSlide = (direction: -1 | 1): void => {
    setActiveIndex((index) => (index + direction + slides.length) % slides.length);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 pb-14 pt-7 sm:px-6 sm:pb-20 sm:pt-10 lg:px-8">
      <div
        role="region"
        aria-label={label}
        aria-roledescription="carousel"
        className="relative isolate min-h-[560px] overflow-hidden rounded-[30px] bg-[#2b261f] sm:min-h-[550px] sm:rounded-[38px]"
      >
        <div className="absolute inset-0 -z-20 overflow-hidden">
          <div
            className="slider-track flex h-full w-full"
            style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          >
            {slides.map((slide, index) => (
              <div
                key={slide.src}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${slides.length}`}
                aria-hidden={index !== activeIndex}
                className="h-full w-full shrink-0"
              >
                <div
                  role="img"
                  aria-label={slide.alt}
                  className="size-full bg-cover bg-center"
                  style={{ backgroundImage: index === activeIndex ? `url("${slide.src}")` : undefined }}
                />
              </div>
            ))}
          </div>
        </div>

        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-[#211d18]/95 via-[#211d18]/75 to-[#211d18]/15 sm:to-[#211d18]/5"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-t from-[#211d18]/35 via-transparent to-[#211d18]/15"
        />

        <div className="relative flex min-h-[560px] flex-col justify-center px-5 py-10 sm:min-h-[550px] sm:px-12 sm:py-16 lg:px-[72px]">
          <span className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-[11px] font-semibold tracking-[0.12em] text-white/90 backdrop-blur-md sm:text-xs">
            <span className="size-1.5 rounded-full bg-[#a8d98d]" />
            {eyebrow}
          </span>
          <h1 className="max-w-[660px] text-[clamp(2.5rem,10vw,4rem)] font-semibold leading-[0.94] tracking-[-0.075em] text-white sm:text-[clamp(3.2rem,8vw,6.6rem)]">
            {title}
            <br />
            <span className="font-serif font-medium italic tracking-[-0.065em] text-[#f4bc8e]">
              {highlight}
            </span>
          </h1>
          <p className="mt-6 max-w-[410px] text-[15px] leading-7 text-white/75 sm:mt-7 sm:text-base">
            {description}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3 sm:mt-9">
            <span className="inline-flex items-center gap-2 px-2 text-xs font-medium text-white/75">
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                className="size-4 text-[#f4bc8e]"
              >
                <path
                  d="M10 17s6-5.3 6-10a6 6 0 1 0-12 0c0 4.7 6 10 6 10Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <circle cx="10" cy="7" r="2" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              {note}
            </span>
          </div>
        </div>

        {slides.length > 1 && (
          <div
            aria-label="Slide controls"
            className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full border border-white/20 bg-[#211d18]/40 p-1.5 text-white backdrop-blur-md sm:right-6 sm:top-6"
          >
            <button
              type="button"
              aria-label="Show previous slide"
              onClick={() => changeSlide(-1)}
              className="flex size-8 items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
                <path
                  d="M16 10H4m0 0 5 5m-5-5 5-5"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.6"
                />
              </svg>
            </button>
            <span
              aria-live="polite"
              aria-atomic="true"
              className="min-w-10 text-center text-[10px] font-semibold tabular-nums"
            >
              {activeIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              aria-label="Show next slide"
              onClick={() => changeSlide(1)}
              className="flex size-8 items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
                <path
                  d="M4 10h12m0 0-5-5m5 5-5 5"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.6"
                />
              </svg>
            </button>
            <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-white/20" />
            <button
              type="button"
              aria-label={isPaused ? "Resume automatic slides" : "Pause automatic slides"}
              aria-pressed={isPaused}
              onClick={() => setIsPaused((paused) => !paused)}
              className="flex size-8 items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {isPaused ? (
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
                  <path
                    d="m7 4.5 9 5.5-9 5.5v-11Z"
                    fill="currentColor"
                    stroke="currentColor"
                    strokeLinejoin="round"
                    strokeWidth="1.3"
                  />
                </svg>
              ) : (
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
                  <path
                    d="M7 5v10m6-10v10"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="2"
                  />
                </svg>
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
