import { backendConfig } from "../config/connection";

export type FoodImage = {
  src: string;
  alt: string;
};

export type FeaturedFood = {
  name: string;
  description: string;
  images: FoodImage[];
  price: number;
  isVegetarian: boolean;
  rating?: number;
};

// Public restaurant shape mirrors the backend model without exposing owner email.
export type Restaurant = {
  _id: string;
  name: string;
  district: string;
  state: string;
  rating: number;
  offer?: string;
  food: FeaturedFood;
  stocks: number;
};

type RestaurantListResponse = {
  success: boolean;
  restaurants?: Restaurant[];
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

export function hasActiveOffer(offer?: string): boolean {
  const normalizedOffer = offer?.trim().toLocaleLowerCase();
  return Boolean(normalizedOffer && normalizedOffer !== "no offers");
}

export function offersMatch(left?: string, right?: string): boolean {
  const normalizedLeft = left?.trim().toLocaleLowerCase();
  const normalizedRight = right?.trim().toLocaleLowerCase();
  return hasActiveOffer(left) && hasActiveOffer(right) && normalizedLeft === normalizedRight;
}

export function resolveRestaurantImageUrl(src: string): string {
  if (!src || /^(https?:|data:|blob:)/i.test(src)) return src;
  if (src.startsWith("//")) return src;
  if (!backendConfig.server) return src;

  try {
    return new URL(src, `${backendConfig.server}/`).toString();
  } catch {
    return src;
  }
}

export async function getRestaurants(): Promise<Restaurant[]> {
  if (!backendConfig.server) return [];

  try {
    const response = await fetch(`${backendConfig.server}/restaurants`, {
      cache: "no-store",
    });
    if (!response.ok) return [];

    const data = (await response.json()) as RestaurantListResponse;
    return data.success && Array.isArray(data.restaurants)
      ? data.restaurants.map((restaurant) => ({
          ...restaurant,
          food: {
            ...restaurant.food,
            images: restaurant.food.images.map((image) => ({
              ...image,
              src: resolveRestaurantImageUrl(image.src),
            })),
          },
        }))
      : [];
  } catch {
    return [];
  }
}

export async function getRestaurantById(id: string): Promise<Restaurant | undefined> {
  return (await getRestaurants()).find((restaurant) => restaurant._id === id);
}

export function searchRestaurants(query: string, items: Restaurant[]): Restaurant[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) return items;

  return items.filter((restaurant) =>
    restaurant.food.name
      .toLocaleLowerCase()
      .includes(normalizedQuery),
  );
}
