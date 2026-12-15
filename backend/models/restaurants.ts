import mongoose, { Schema, type Model } from "mongoose";

export interface FoodImage {
  src: string;
  alt: string;
  publicId?: string;
}

export interface FeaturedFood {
  name: string;
  description: string;
  images: FoodImage[];
  price: number;
  isVegetarian: boolean;
  rating?: number;
}

export const RESTAURANT_OFFERS = ["Buy 1, get 1", "25% off", "Free delivery", "No offers"] as const;
export type RestaurantOffer = (typeof RESTAURANT_OFFERS)[number];

export interface Restaurant {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  district: string;
  state: string;
  rating: number;
  offer?: RestaurantOffer;
  food: FeaturedFood;
  stocks: number;
  Revenue: number;
}

export interface RestaurantMenuItem {
  _id: mongoose.Types.ObjectId;
  restaurantId: mongoose.Types.ObjectId;
  email: string;
  offer: RestaurantOffer;
  food: FeaturedFood;
  stocks: number;
  Revenue: number;
}

const foodImageSchema = new Schema<FoodImage>(
  {
    src: { type: String, required: true },
    alt: { type: String, required: true },
    publicId: { type: String },
  },
  { _id: false },
);

const featuredFoodSchema = new Schema<FeaturedFood>(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    images: { type: [foodImageSchema], required: true },
    price: { type: Number, required: true, min: 0 },
    isVegetarian: { type: Boolean, required: true },
    rating: { type: Number, required: true, min: 0, max: 5, default: 0 },
  },
  { _id: false },
);

const restaurantSchema = new Schema<Restaurant>({
  email: { type: String, required: true, trim: true, lowercase: true, index: true },
  name: { type: String, required: true, trim: true, unique: true },
  district: { type: String, required: true, trim: true },
  state: { type: String, required: true, trim: true },
  rating: { type: Number, required: true, min: 0, max: 5 },
  offer: { type: String, enum: RESTAURANT_OFFERS, trim: true, default: "No offers" },
  food: { type: featuredFoodSchema, required: true },
  stocks: { type: Number, required: true, min: 0, validate: Number.isInteger },
  Revenue: { type: Number, required: true, min: 0, default: 0 }
});

const restaurantMenuItemSchema = new Schema<RestaurantMenuItem>({
  restaurantId: { type: Schema.Types.ObjectId, ref: "restaurants", required: true, index: true },
  email: { type: String, required: true, trim: true, lowercase: true, index: true },
  offer: { type: String, enum: RESTAURANT_OFFERS, trim: true, default: "No offers" },
  food: { type: featuredFoodSchema, required: true },
  stocks: { type: Number, required: true, min: 0, validate: Number.isInteger },
  Revenue: { type: Number, required: true, min: 0, default: 0 }
});

export const restaurants: Model<Restaurant> =
  (mongoose.models.restaurants as Model<Restaurant> | undefined) ??
  mongoose.model<Restaurant>("restaurants", restaurantSchema);

export const restaurantMenuItems: Model<RestaurantMenuItem> =
  (mongoose.models.restaurantMenuItems as Model<RestaurantMenuItem> | undefined) ??
  mongoose.model<RestaurantMenuItem>("restaurantMenuItems", restaurantMenuItemSchema);

  
