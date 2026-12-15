export type FoodImage = {
  src: string;
  alt: string;
  publicId?: string;
};

export type FeaturedFood = {
  name: string;
  description: string;
  images: FoodImage[];
  price: number;
  isVegetarian: boolean;
  rating?: number;
};

export type RestaurantRecord = {
  _id: string;
  name: string;
  email: string;
  district: string;
  state: string;
  rating: number;
  offer?: string;
  food: FeaturedFood;
  stocks: number;
  Revenue?: number;
  menuItemId?: string;
  isMenuItem?: boolean;
};

export type Order = { id: string; customer: string; item: string; time: string; total: number; status: string };

export const recentOrders: Order[] = [
  { id: "MM-2841", customer: "Maya R.", item: "2 items · Sunday smash burger", time: "2 min ago", total: 33, status: "Preparing" },
  { id: "MM-2840", customer: "Arjun K.", item: "1 item · Wild mushroom pizza", time: "8 min ago", total: 18, status: "Ready for pickup" },
  { id: "MM-2839", customer: "Nina S.", item: "3 items · Crispy chicken bowl", time: "14 min ago", total: 42.75, status: "Out for delivery" },
];

export const money = (value: number): string =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(value);
