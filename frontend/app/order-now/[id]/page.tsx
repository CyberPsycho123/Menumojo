import { notFound, redirect } from "next/navigation";
import { Suspense, type JSX } from "react";
import type { Metadata } from "next";
import Footer from "../../components/Footer";
import Navbar from "../../components/Navbar";
import RestaurantItemPage from "../../components/RestaurantItemPage";
import { getRestaurantById, resolveRestaurantImageUrl } from "../../data/restaurants";
import { canonicalUrl } from "../../config/site";

type OrderNowPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: OrderNowPageProps): Promise<Metadata> {
  const { id } = await params;
  const restaurant = await getRestaurantById(id);

  if (!restaurant) {
    return {
      title: "Restaurant not found",
      robots: { index: false, follow: true },
    };
  }

  const title = `${restaurant.food.name} from ${restaurant.name}`;
  const description = `${restaurant.food.description} Order from ${restaurant.name} in ${restaurant.district}, ${restaurant.state} with MenuMojo.`;
  const canonical = canonicalUrl(`/order-now/${restaurant._id}`);

  return {
    title,
    description,
    ...(canonical ? { alternates: { canonical } } : {}),
    openGraph: {
      title,
      description,
      ...(canonical ? { url: canonical } : {}),
      images: [
        {
          url: resolveRestaurantImageUrl(restaurant.food.images[0].src),
          alt: restaurant.food.images[0].alt,
        },
      ],
    },
  };
}

function OrderNowFallback(): JSX.Element {
  return (
    <div aria-hidden="true" className="mx-auto max-w-7xl animate-pulse px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="aspect-[4/3] rounded-[24px] bg-[#f1eee8]" />
        <div className="space-y-4 py-4">
          <div className="h-8 w-2/3 rounded bg-[#f1eee8]" />
          <div className="h-5 w-1/3 rounded bg-[#f1eee8]" />
          <div className="h-24 rounded bg-[#f1eee8]" />
        </div>
      </div>
    </div>
  );
}

async function OrderNowContent({
  params,
  searchParams,
}: OrderNowPageProps): Promise<JSX.Element> {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const restaurant = await getRestaurantById(id);

  if (!restaurant) notFound();

  if (Object.keys(query).length > 0) {
    redirect(`/order-now/${restaurant._id}`);
  }

  return <RestaurantItemPage restaurant={restaurant} item={restaurant.food} />;
}

export default function OrderNowPage(props: OrderNowPageProps): JSX.Element {
  return (
    <>
      <Navbar />
      <Suspense fallback={<OrderNowFallback />}>
        <OrderNowContent {...props} />
      </Suspense>
      <Footer />
    </>
  );
}
