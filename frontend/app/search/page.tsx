import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import type { JSX } from "react";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { getRestaurants, hasActiveOffer, searchRestaurants } from "../data/restaurants";
import { canonicalUrl } from "../config/site";

type SearchPageProps = {
  searchParams: Promise<{ q?: string | string[] }>;
};

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const params = await searchParams;
  const query = Array.isArray(params.q) ? params.q[0] ?? "" : params.q ?? "";
  const trimmedQuery = query.trim();
  const canonical = canonicalUrl("/search");

  return {
    title: trimmedQuery
      ? `Search Results for ${trimmedQuery}`
      : "Search Restaurants & Dishes",
    description: trimmedQuery
      ? `Explore restaurants and dishes matching “${trimmedQuery}” on MenuMojo.`
      : "Search neighborhood restaurants and featured dishes to find your next favorite meal.",
    ...(canonical ? { alternates: { canonical } } : {}),
    ...(trimmedQuery ? { robots: { index: false, follow: true } } : {}),
  };
}

export default function SearchPage({
  searchParams,
}: SearchPageProps): JSX.Element {
  return (
    <>
      <Navbar />
      <Suspense fallback={<SearchLoading />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
      <Footer />
    </>
  );
}

function SearchLoading(): JSX.Element {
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

async function SearchResults({
  searchParams,
}: SearchPageProps): Promise<JSX.Element> {
  const params = await searchParams;
  const query = Array.isArray(params.q) ? params.q[0] ?? "" : params.q ?? "";
  const results = searchRestaurants(query, await getRestaurants());
  const trimmedQuery = query.trim();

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
          <h1 className="mt-3 max-w-3xl text-[clamp(2.2rem,7vw,4.5rem)] font-semibold leading-[0.98] tracking-[-0.07em]">
            {trimmedQuery ? (
              <>
                Results for{" "}
                <span className="font-serif font-medium italic text-[#df6044]">
                  &ldquo;{trimmedQuery}&rdquo;
                </span>
              </>
            ) : (
              <>
                Find your next{" "}
                <span className="font-serif font-medium italic text-[#df6044]">
                  favorite.
                </span>
              </>
            )}
          </h1>
        </div>
      </section>

      <section
        aria-labelledby="results-heading"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8"
      >
        <div className="mb-6 flex flex-col gap-2 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-[0.17em] text-[#df6044]">
              {trimmedQuery ? "YOUR NEXT GOOD BITE" : "LOCAL FAVORITES"}
            </p>
            <h2
              id="results-heading"
              className="mt-2 text-2xl font-semibold tracking-[-0.05em] sm:text-[32px]"
            >
              {trimmedQuery ? "Matching dishes" : "Popular dishes near you"}
            </h2>
          </div>
        </div>

        {results.length > 0 ? (
          <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {results.map((restaurant) => (
              <article
                key={restaurant.name}
                className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-[#eee9e1] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#e6ddd1] hover:shadow-[0_18px_40px_-24px_rgba(47,39,30,0.24)]"
              >
                <div className="relative aspect-[1.4/1] w-full shrink-0 overflow-hidden sm:aspect-[1.45/1]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={restaurant.food.images[0].src} alt={restaurant.food.images[0].alt} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover object-center transition-transform duration-500 group-hover:scale-105" />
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
                    <h3 className="text-[13px] font-semibold leading-5 tracking-[-0.03em] sm:text-base">
                      {restaurant.food.name}
                      
                    </h3>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#eaf2e6] px-1.5 py-1 text-[9px] font-bold text-[#3d7143] sm:px-2 sm:text-[10px]">
                      <span aria-hidden="true">★</span>
                      {restaurant.rating}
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
            <span
              aria-hidden="true"
              className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#fff0e9] text-2xl text-[#df6044]"
            >
              ✦
            </span>
            <h3 className="mt-5 text-lg font-semibold tracking-[-0.035em] sm:text-xl">
              No exact matches just yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-[#81786d] sm:text-sm sm:leading-6">
              Try another restaurant or dish, or browse all of our neighborhood
              favorites.
            </p>
            <Link
              href="/search"
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-[#29251f] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#df6044] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] sm:text-sm"
            >
              Browse all restaurants
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
