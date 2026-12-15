import Link from "next/link";
import type { Metadata } from "next";
import { Suspense, type JSX } from "react";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import Slider from "../components/Slider";
import { getRestaurants, offersMatch } from "../data/restaurants";
import { canonicalUrl } from "../config/site";

export const metadata: Metadata = {
  title: "Restaurant Deals, Discounts & Free Delivery",
  description:
    "Explore MenuMojo restaurant deals, including discounts, buy-one-get-one offers, and free delivery from local favorites.",
  alternates: {
    ...(canonicalUrl("/offers") ? { canonical: canonicalUrl("/offers") } : {}),
  },
};

type Offer = {
  id: string;
  offer: string;
  eyebrow: string;
  discount: string;
  title: string;
  description: string;
  terms: string;
  tone: "coral" | "green" | "gold";
};

const offers: Offer[] = [
  {
    id: "first-bite",
    offer: "25% off",
    eyebrow: "A LITTLE WELCOME",
    discount: "25% off",
    title: "Your first bite is on us",
    description:
      "Enjoy 25% off a delicious meal from one of our neighborhood favorites.",
    terms: "Available on menu items marked with this offer.",
    tone: "coral",
  },
  {
    id: "share-the-love",
    offer: "Buy 1, get 1",
    eyebrow: "BETTER TOGETHER",
    discount: "Buy 1, get 1",
    title: "One for you, one to share",
    description:
      "Double the comfort, double the joy with buy one, get one on selected dishes.",
    terms: "Available on menu items marked with this offer.",
    tone: "green",
  },
  {
    id: "delivery-day",
    offer: "Free delivery",
    eyebrow: "A LITTLE EXTRA",
    discount: "Free delivery",
    title: "Let the good food come to you",
    description:
      "Order from local favorites and enjoy delivery on us and dont waste this offer",
    terms: "Available on menu items marked with this offer.",
    tone: "gold",
  },
];

const toneStyles: Record<Offer["tone"], { surface: string; accent: string }> = {
  coral: {
    surface: "bg-[#fff0e9]",
    accent: "bg-[#df6044] text-white",
  },
  green: {
    surface: "bg-[#eaf1e4]",
    accent: "bg-[#54734c] text-white",
  },
  gold: {
    surface: "bg-[#f6efdb]",
    accent: "bg-[#ad7b2e] text-white",
  },
};

export default function OffersPage(): JSX.Element {
  return (
    <>
      <Navbar />
      <Suspense fallback={<OffersContentFallback />}>
        <OffersContent />
      </Suspense>
      <Footer />
    </>
  );
}

async function OffersContent(): Promise<JSX.Element> {
  const restaurants = await getRestaurants();
  const availableOffers = offers.filter((offer) =>
    restaurants.some((restaurant) => offersMatch(restaurant.offer, offer.offer)),
  );

  return (
      <main className="min-h-screen bg-[#fffdf9] text-[#29251f]">
        <Slider
          label="Featured offers"
          eyebrow="GOOD THINGS, A LITTLE CLOSER"
          title="A little more"
          highlight="for your appetite."
          description="Good meals feel even better with a little something extra. Browse the latest MenuMojo treats and find your next favorite."
          note="Offers worth sharing"
        />
        <section
          id="offers"
          aria-labelledby="offers-heading"
          className="mx-auto max-w-7xl px-4 pb-16 pt-3 sm:px-6 sm:pb-20 lg:px-8"
        >
          <div className="mb-7 flex flex-col gap-3 sm:mb-9 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-bold tracking-[0.17em] text-[#df6044]">
                A GOOD DEAL, A GREAT MEAL
              </p>
              <h2
                id="offers-heading"
                className="mt-2 text-2xl font-semibold tracking-[-0.05em] sm:text-[32px]"
              >
                Little offers. Big yum.
              </h2>
            </div>
          </div>

          <div className="grid items-stretch gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {availableOffers.map((offer) => {
              const style = toneStyles[offer.tone];

              return (
                <article
                  key={offer.id}
                  className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-[#eee9e1] bg-white shadow-[0_8px_24px_-22px_rgba(47,39,30,0.3)] transition-all duration-300 hover:-translate-y-1 hover:border-[#e6ddd1] hover:shadow-[0_22px_48px_-26px_rgba(47,39,30,0.3)]"
                >
                  <div className={`relative overflow-hidden px-5 pb-5 pt-6 sm:px-6 sm:pb-6 ${style.surface}`}>
                    <span
                      aria-hidden="true"
                      className="absolute -right-8 -top-10 size-36 rounded-full border border-current/10 transition-transform duration-500 group-hover:scale-110"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -right-3 -top-5 size-24 rounded-full border border-current/10"
                    />
                    <div className="relative flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[9px] font-bold tracking-[0.16em] text-[#766c60] sm:text-[10px]">
                          {offer.eyebrow}
                        </p>
                        <p className="mt-3 text-[clamp(1.7rem,5vw,2.4rem)] font-semibold leading-none tracking-[-0.065em] text-[#29251f]">
                          {offer.discount}
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className={`flex size-10 shrink-0 items-center justify-center rounded-full text-lg shadow-sm transition-transform duration-300 group-hover:rotate-12 group-hover:scale-105 ${style.accent}`}
                      >
                        ✦
                      </span>
                    </div>
                    <p className="relative mt-5 text-[10px] font-semibold text-[#514a40]">
                      {restaurants.filter((restaurant) => offersMatch(restaurant.offer, offer.offer)).length} matching menu items
                    </p>
                  </div>

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <h3 className="text-lg font-semibold tracking-[-0.035em] sm:text-xl">
                      {offer.title}
                    </h3>
                    <p className="mt-2 text-xs leading-5 text-[#81786d] sm:text-sm sm:leading-6">
                      {offer.description}
                    </p>
                    <p className="mt-4 border-t border-[#f1eee8] pt-3 text-[10px] leading-4 text-[#968d82] sm:mt-5 sm:text-[11px]">
                      {offer.terms}
                    </p>
                    <Link
                      href={`/restaurant?offer=${encodeURIComponent(offer.offer)}`}
                      className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#29251f] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#df6044] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] sm:mt-6 sm:text-sm"
                    >
                      View items
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
          {availableOffers.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#e4ddd2] bg-[#faf8f3] px-5 py-10 text-center text-sm text-[#81786d]">
              There are no menu items with active offers right now. Check back soon.
            </p>
          ) : null}
        </section>

        <section className="bg-[#f7f5ef] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-5 rounded-[22px] border border-[#eee9e1] bg-[#fffdf9] p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-8">
            <div>
              <p className="text-[10px] font-bold tracking-[0.15em] text-[#df6044]">
                THE GOOD STUFF IS NEARBY
              </p>
              <h2 className="mt-2 text-xl font-semibold tracking-[-0.04em] sm:text-2xl">
                Hungry for something wonderful?
              </h2>
              <p className="mt-1.5 text-xs leading-5 text-[#81786d] sm:text-sm">
                Explore the neighborhood and find a meal worth looking forward to.
              </p>
            </div>
            <Link
              href="/restaurant"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#df6044] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#cc5037] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] sm:text-sm"
            >
              Explore restaurants
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </main>
  );
}

function OffersContentFallback(): JSX.Element {
  return (
    <main aria-hidden="true" className="min-h-[60vh] bg-[#fffdf9] px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl animate-pulse gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => <div key={index} className="h-64 rounded-[22px] bg-[#f1eee8]" />)}
      </div>
    </main>
  );
}
