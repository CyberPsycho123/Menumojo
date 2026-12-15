import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import type { JSX } from "react";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import {
  getRestaurants,
  hasActiveOffer,
  offersMatch,
} from "../data/restaurants";
import { canonicalUrl } from "../config/site";

type RestaurantPageProps = {
  searchParams: Promise<{ offer?: string | string[] }>;
};

type OfferFilter = {
  offer: string;
  label: string;
  title: string;  
  description: string;
};

const offerFilters: OfferFilter[] = [
  {
    offer: "25% off",
    label: "25% off",
    title: "Take 25% off your next bite",
    description: "Save on a delicious meal from participating local favorites.",
  },
  {
    offer: "Buy 1, get 1",
    label: "Buy 1, get 1",
    title: "Good things come in pairs",
    description: "Find restaurants with buy one, get one deals on selected dishes.",
  },
  {
    offer: "Free delivery",
    label: "Free delivery",
    title: "A favorite, delivered on us",
    description: "Explore local restaurants offering free delivery.",
  },
];

export async function generateMetadata({
  searchParams,
}: RestaurantPageProps): Promise<Metadata> {
  const params = await searchParams;
  const offerParam = Array.isArray(params.offer)
    ? params.offer[0] ?? ""
    : params.offer ?? "";
  const activeOffer = offerFilters.find((offer) => offersMatch(offer.offer, offerParam));
  const canonical = canonicalUrl("/restaurant");

  return {
    title: activeOffer
      ? `${activeOffer.label} Restaurant Offers`
      : "Discover Local Restaurants & Menus",
    description: activeOffer
      ? `${activeOffer.description} Browse participating restaurants in your neighborhood with MenuMojo.`
      : "Browse local restaurants, discover featured dishes, and find a neighborhood favorite with MenuMojo.",
    ...(canonical ? { alternates: { canonical } } : {}),
    ...(activeOffer ? { robots: { index: false, follow: true } } : {}),
  };
}

function isOfferFilter(value: string): boolean {
  return offerFilters.some((offer) => offersMatch(offer.offer, value));
}

export default function RestaurantPage({
  searchParams,
}: RestaurantPageProps): JSX.Element {
  return (
    <>
      <Navbar />
      <Suspense fallback={<RestaurantPageFallback />}>
        <RestaurantResults searchParams={searchParams} />
      </Suspense>
      <Footer />
    </>
  );
}

function RestaurantPageFallback(): JSX.Element {
  return (
    <main aria-hidden="true" className="min-h-[60vh] bg-[#fffdf9] px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse">
        <div className="h-20 max-w-xl rounded-2xl bg-[#f1eee8]" />
        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => <div key={index} className="aspect-[1.4/1] rounded-[20px] bg-[#f1eee8]" />)}
        </div>
      </div>
    </main>
  );
}

async function RestaurantResults({
  searchParams,
}: RestaurantPageProps): Promise<JSX.Element> {
  const params = await searchParams;
  const offerParam = Array.isArray(params.offer)
    ? params.offer[0] ?? ""
    : params.offer ?? "";
  const activeOffer = isOfferFilter(offerParam)
    ? offerFilters.find((offer) => offersMatch(offer.offer, offerParam))
    : undefined;
  const selectedOffer = activeOffer?.offer ?? null;
  const restaurants = await getRestaurants();
  const matchingRestaurants = selectedOffer
    ? restaurants.filter(
        (restaurant) =>
          offersMatch(restaurant.offer, selectedOffer),
      )
    : restaurants.filter((restaurant) => hasActiveOffer(restaurant.offer));

  return (
    <main className="min-h-screen bg-[#fffdf9] text-[#29251f]">
      <section className="relative isolate overflow-hidden border-b border-[#eee9e1] bg-[#f7f2e9]">
        <div
          aria-hidden="true"
          className="absolute -right-20 -top-32 -z-10 size-80 rounded-full bg-[#f1c8a9]/35 blur-3xl sm:size-[30rem]"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-36 -left-20 -z-10 size-72 rounded-full bg-[#e6eadb]/75 blur-3xl"
        />
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-[72px]">
          <p className="text-[10px] font-bold tracking-[0.18em] text-[#df6044] sm:text-[11px]">
            GOOD FOOD, A LITTLE EXTRA
          </p>
          <h1 className="mt-3 max-w-3xl text-[clamp(2.2rem,7vw,4.5rem)] font-semibold leading-[0.98] tracking-[-0.07em]">
            {activeOffer ? (
              <>
                Restaurants with{" "}
                <span className="font-serif font-medium italic text-[#df6044]">
                  {activeOffer.label}.
                </span>
              </>
            ) : (
              <>
                Good food.
                <br />
                <span className="font-serif font-medium italic text-[#df6044]">
                  Great offers.
                </span>
              </>
            )}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-[#766c60] sm:text-base sm:leading-7">
            {activeOffer?.description ??
              "Browse neighborhood restaurants serving up 25% off, buy one get one, and free delivery."}
          </p>

          <nav aria-label="Filter restaurants by offer" className="mt-7 flex flex-wrap gap-2">
            <Link
              href="/restaurant"
              aria-current={selectedOffer ? undefined : "page"}
              className={`rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] ${
                selectedOffer === null
                  ? "border-[#29251f] bg-[#29251f] text-white"
                  : "border-[#e6ddd1] bg-white/80 text-[#514a40] hover:border-[#df6044]/40 hover:text-[#df6044]"
              }`}
            >
              All offers
            </Link>
            {offerFilters.map((offer) => (
              <Link
                key={offer.offer}
                href={`/restaurant?offer=${encodeURIComponent(offer.offer)}`}
                aria-current={selectedOffer === offer.offer ? "page" : undefined}
                className={`rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] ${
                  selectedOffer === offer.offer
                    ? "border-[#df6044] bg-[#df6044] text-white"
                    : "border-[#e6ddd1] bg-white/80 text-[#514a40] hover:border-[#df6044]/40 hover:text-[#df6044]"
                }`}
              >
                {offer.label}
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <section
        aria-labelledby="restaurants-heading"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8"
      >
        <div className="mb-6 flex flex-col gap-2 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-[0.17em] text-[#df6044]">
              {activeOffer ? activeOffer.label.toUpperCase() : "LOCAL FAVORITES"}
            </p>
            <h2
              id="restaurants-heading"
              className="mt-2 text-2xl font-semibold tracking-[-0.05em] sm:text-[32px]"
            >
              {activeOffer ? activeOffer.title : "Restaurants worth a visit"}
            </h2>
          </div>
          <p className="text-xs text-[#81786d] sm:pb-1 sm:text-sm">
            {matchingRestaurants.length}{" "}
            {matchingRestaurants.length === 1 ? "menu item" : "menu items"}
          </p>
        </div>

        {matchingRestaurants.length > 0 ? (
          <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {matchingRestaurants.map((restaurant) => (
              <article
                key={restaurant._id}
                className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-[#eee9e1] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#e6ddd1] hover:shadow-[0_18px_40px_-24px_rgba(47,39,30,0.24)]"
              >
                <div className="relative aspect-[1.4/1] w-full shrink-0 overflow-hidden sm:aspect-[1.45/1]">
                  <Link
                    href={`/order-now/${restaurant._id}`}
                    aria-label={`Order from ${restaurant.name}`}
                    className="absolute inset-0"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={restaurant.food.images[0].src} alt={restaurant.food.images[0].alt} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover object-center transition-transform duration-500 group-hover:scale-105" />
                  </Link>
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/5"
                  />
                  {restaurant.stocks <= 0 ? (
                    <span className="absolute right-2 top-2 rounded-md bg-white/95 px-2 py-1.5 text-[8px] font-bold text-[#a74434] shadow-sm sm:right-3.5 sm:top-3.5 sm:text-[9px]">
                      Out of stock
                    </span>
                  ) : null}
                  {hasActiveOffer(restaurant.offer) ? (
                    <span className="absolute bottom-2 left-2 rounded-md bg-[#df6044] px-2 py-1.5 text-[7px] font-bold tracking-[0.04em] text-white shadow-sm sm:bottom-3.5 sm:left-3.5 sm:text-[9px] sm:tracking-[0.07em]">
                      {restaurant.offer?.trim()}
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col p-3 sm:p-4">
                  <div className="flex items-start justify-between gap-1.5">
                    <Link
                      href={`/order-now/${restaurant._id}`}
                      className="text-[13px] font-semibold leading-5 tracking-[-0.03em] hover:text-[#df6044] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-[#df6044] sm:text-base"
                    >
                      {restaurant.food.name}
                    </Link>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#eaf2e6] px-1.5 py-1 text-[9px] font-bold text-[#3d7143] sm:px-2 sm:text-[10px]">
                      <span aria-hidden="true">★</span>
                      {(restaurant.food.rating ?? 0).toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-2 text-[9px] font-medium leading-4 text-[#a1988c] sm:text-[11px]">
                    {restaurant.name}
                  </p>
                  {restaurant.stocks > 0 ? (
                    <Link
                      href={`/order-now/${restaurant._id}`}
                      className="mt-3 inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full bg-[#29251f] px-3 text-[10px] font-semibold text-white transition-colors hover:bg-[#df6044] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] sm:min-h-10 sm:text-xs"
                    >
                      Order now
                      <span aria-hidden="true">→</span>
                    </Link>
                  ) : (
                    <span className="mt-3 inline-flex min-h-9 items-center justify-center rounded-full bg-[#f0eeeb] px-3 text-[10px] font-semibold text-[#8a8176] sm:min-h-10 sm:text-xs">
                      Out of stock
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-[24px] border border-dashed border-[#e4ddd2] bg-[#faf8f3] px-5 py-12 text-center sm:px-8 sm:py-16">
            <h3 className="text-lg font-semibold tracking-[-0.035em] sm:text-xl">
              {activeOffer ? "No menu items found for this offer" : "No active offers right now"}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-[#81786d] sm:text-sm sm:leading-6">
              Try another offer or check back when restaurants add new offers.
            </p>
            <Link
              href={activeOffer ? "/restaurant" : "/home#restaurants"}
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-[#29251f] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#df6044] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] sm:text-sm"
            >
              Browse all menu items
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
