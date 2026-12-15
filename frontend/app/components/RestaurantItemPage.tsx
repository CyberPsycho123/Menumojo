import Link from "next/link";
import type { JSX } from "react";
import type { FeaturedFood, Restaurant } from "../data/restaurants";
import SingleItemOrder from "./SingleItemOrder";

type RestaurantItemPageProps = {
  restaurant: Restaurant;
  item: FeaturedFood;
};

export default function RestaurantItemPage({
  restaurant,
  item,
}: RestaurantItemPageProps): JSX.Element {
  return (
    <main className="min-h-screen bg-[#fffdf9] text-[#29251f]">
      <section className="mx-auto max-w-7xl px-4 pb-12 pt-5 sm:px-6 sm:pb-16 sm:pt-8 lg:px-8">
        <div className="mb-6">
          <Link
            href="/restaurant"
            className="inline-flex items-center gap-2 rounded-full px-1 py-2 text-xs font-semibold text-[#766c60] transition-colors hover:text-[#df6044] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044]"
          >
            <span aria-hidden="true">←</span>
            All restaurants
          </Link>
        </div>
        <SingleItemOrder item={item} restaurant={restaurant} />
      </section>
    </main>
  );
}
