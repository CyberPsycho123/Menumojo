import type { Metadata } from "next";
import { Suspense, type JSX } from "react";
import Footer from "../components/Footer";
import RestaurantExplorer from "../components/RestaurantExplorer";
import Navbar from "../components/Navbar";
import Slider from "../components/Slider";
import { getRestaurants, resolveRestaurantImageUrl } from "../data/restaurants";
import { canonicalUrl, siteUrl } from "../config/site";

export const metadata: Metadata = {
  title: "Find Restaurants & Food Delivery in India",
  description:
    "Browse Indian, Chinese, and Italian food from neighborhood restaurants. Explore dishes, compare prices, and find your next favorite meal.",
  alternates: {
    ...(canonicalUrl("/home") ? { canonical: canonicalUrl("/home") } : {}),
  },
};

export default function Home(): JSX.Element {
  return (
    <>
      <Navbar />
      <Suspense fallback={<HomeContentFallback />}>
        <HomeContent />
      </Suspense>
      <Footer />
    </>
  );
}

async function HomeContent(): Promise<JSX.Element> {
  const restaurants = await getRestaurants();
  const restaurantListSchema = siteUrl
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Featured neighborhood restaurants",
        itemListElement: restaurants.map((restaurant, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "Restaurant",
            name: restaurant.name,
            url: new URL(`/order-now/${restaurant._id}`, siteUrl).toString(),
            image: resolveRestaurantImageUrl(restaurant.food.images[0].src),
            address: {
              "@type": "PostalAddress",
              addressLocality: restaurant.district,
              addressRegion: restaurant.state,
              addressCountry: "IN",
            },
            makesOffer: {
              "@type": "Offer",
              price: restaurant.food.price,
              itemOffered: {
                "@type": "MenuItem",
                name: restaurant.food.name,
                description: restaurant.food.description,
              },
            },
          },
        })),
      }
    : null;

  return (
      <main className="min-h-screen bg-[#fffdf9] text-[#29251f]">
        {restaurantListSchema ? (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(restaurantListSchema).replace(
                /</g,
                "\\u003c",
              ),
            }}
          />
        ) : null}
        <Slider
          label="Featured food"
          eyebrow="YOUR CITY, SERVED FRESH"
          title="Good food."
          highlight="Great mood."
          description="Your next favorite meal is just around the corner. Find the spots everyone's talking about."
          note="Made for your neighborhood"
        />

        <RestaurantExplorer restaurants={restaurants} />

        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-[72px] lg:px-8">
          <div className="relative overflow-hidden rounded-[28px] bg-[#e8eee1] px-6 py-9 sm:px-10 sm:py-11 lg:px-14">
            <div
              aria-hidden="true"
              className="absolute -right-10 -top-20 size-64 rounded-full border border-[#b7c8aa]/50 sm:right-12 sm:top-[-180px] sm:size-[390px]"
            />
            <div
              aria-hidden="true"
              className="absolute -right-3 -top-12 size-48 rounded-full border border-[#b7c8aa]/45 sm:right-20 sm:top-[-135px] sm:size-[280px]"
            />
            <div className="relative flex flex-col justify-between gap-8 sm:flex-row sm:items-center">
              <div className="max-w-[500px]">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1.5 text-[10px] font-bold tracking-[0.12em] text-[#55724b]">
                  <span aria-hidden="true">✦</span>
                  A GOOD THING GOING
                </span>
                <h2 className="mt-4 text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-[1.05] tracking-[-0.06em] text-[#303a2b]">
                  Little treats.
                  <br />
                  <span className="font-serif font-medium italic">Lovely surprises.</span>
                </h2>
                <p className="mt-3 max-w-[390px] text-sm leading-6 text-[#65715f]">
                  Discover local spots, try something new, and find a little joy
                  in your everyday order.
                </p>
              </div>

            </div>
          </div>
        </section>

      </main>
  );
}

function HomeContentFallback(): JSX.Element {
  return (
    <main aria-hidden="true" className="min-h-[60vh] bg-[#fffdf9] px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse">
        <div className="h-8 w-48 rounded bg-[#eee9e1]" />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => <div key={index} className="aspect-[1.4/1] rounded-[20px] bg-[#f1eee8]" />)}
        </div>
      </div>
    </main>
  );
}
