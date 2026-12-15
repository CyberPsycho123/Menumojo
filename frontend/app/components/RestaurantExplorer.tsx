import Link from "next/link";
import type { JSX } from "react";
import { hasActiveOffer, type Restaurant } from "../data/restaurants";

type RestaurantExplorerProps = {
  restaurants: Restaurant[];
};

export default function RestaurantExplorer({
  restaurants,
}: RestaurantExplorerProps): JSX.Element {
  return (
    <section
      id="restaurants"
      aria-labelledby="restaurants-heading"
      className="bg-[#f7f5ef] py-14 sm:py-[72px]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 sm:mb-9">
          <p className="text-[11px] font-bold tracking-[0.17em] text-[#df6044]">
            GOOD THINGS, CLOSE BY
          </p>
          <h2
            id="restaurants-heading"
            className="mt-2 text-2xl font-semibold tracking-[-0.045em] sm:text-[32px]"
          >
            Your neighborhood, on a plate
          </h2>
          <p className="mt-2 text-sm text-[#81786d]">
            A few local favorites we think you&apos;ll love.
          </p>
        </div>

        <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
          {restaurants.map((restaurant) => (
            <article
              key={restaurant._id}
              className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-[#eee9e1] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#e6ddd1] hover:shadow-[0_18px_40px_-24px_rgba(47,39,30,0.24)]"
            >
              <Link
                href={`/order-now/${restaurant._id}`}
                aria-label={`Order from ${restaurant.name}`}
                className="relative block aspect-[1.45/1] w-full shrink-0 overflow-hidden"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={restaurant.food.images[0].src}
                  alt={restaurant.food.images[0].alt}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 size-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/5"
                />
                {restaurant.stocks <= 0 ? (
                  <span className="absolute right-2.5 top-2.5 rounded-md bg-white/95 px-2 py-1.5 text-[8px] font-bold text-[#a74434] shadow-sm sm:right-3.5 sm:top-3.5 sm:text-[9px]">
                    Out of stock
                  </span>
                ) : null}
                {hasActiveOffer(restaurant.offer) ? (
                  <span className="absolute bottom-2.5 left-2.5 rounded-md bg-[#df6044] px-2 py-1.5 text-[8px] font-bold tracking-[0.05em] text-white shadow-sm sm:bottom-3.5 sm:left-3.5 sm:px-2.5 sm:text-[9px] sm:tracking-[0.08em]">
                    {restaurant.offer?.trim()}
                  </span>
                ) : null}
              </Link>

              <div className="flex flex-1 flex-col p-3 sm:p-[17px]">
                <Link
                  href={`/order-now/${restaurant._id}`}
                  className="text-sm font-semibold leading-5 tracking-[-0.025em] text-[#29251f] hover:text-[#df6044] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-[#df6044] sm:text-base"
                >
                  {restaurant.food.name}
                </Link>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <p className="min-w-0 truncate text-xs font-medium text-[#514a40]">
                    {restaurant.name}
                  </p>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#eaf2e6] px-1.5 py-1 text-[11px] font-bold text-[#3d7142]">
                    <span aria-hidden="true" className="text-[10px]">★</span>
                    {(restaurant.food.rating ?? 0).toFixed(1)}
                  </span>
                </div>
                <p className="mt-1.5 text-[10px] text-[#8a8176]">
                  {restaurant.district} · {restaurant.state}
                </p>
                {restaurant.stocks > 0 ? (
                  <Link
                    href={`/order-now/${restaurant._id}`}
                    className="mt-3 inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#29251f] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#df6044] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044]"
                  >
                    Order now <span aria-hidden="true">→</span>
                  </Link>
                ) : (
                  <span className="mt-3 inline-flex min-h-10 items-center justify-center rounded-full bg-[#f0eeeb] px-4 text-xs font-semibold text-[#8a8176]">
                    Out of stock
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
