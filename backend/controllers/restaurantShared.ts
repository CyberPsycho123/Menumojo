import express from "express";
import jwt from "jsonwebtoken";
import { RESTAURANT_OFFERS, type RestaurantOffer } from "../models/restaurants.ts";
import { owners } from "../models/ownerauth.ts";

export type FoodImageInput = { src: string; alt: string; publicId?: string };

export type FoodInput = {
  name: string;
  description: string;
  images: FoodImageInput[];
  price: number;
  isVegetarian: boolean;
};

export type RestaurantDetailsInput = {
  offer: RestaurantOffer;
  food: FoodInput;
  stocks: number;
};

export async function ownerRestaurantDetails(email: string) {
  return owners.findOne({ email }).select("restaurant_name district state").lean();
}

export function ownerEmail(req: express.Request, res: express.Response): string | null {
  try {
    const token = req.cookies.ownerToken;
    if (!token) {
      res.status(401).json({ success: false, message: "Please sign in to your restaurant owner account." });
      return null;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
    if (typeof decoded === "string" || typeof decoded.email !== "string" || decoded.role !== "owner") {
      res.clearCookie("ownerToken", {
        httpOnly: true,
        secure: true,
        sameSite: "none",
      });
      res.status(401).json({ success: false, message: "Your owner session is invalid. Please sign in again." });
      return null;
    }

    return decoded.email.trim().toLowerCase();
  } catch (error: unknown) {
    const status = error instanceof jwt.JsonWebTokenError ? 401 : 500;
    if (status === 401) {
      res.clearCookie("ownerToken", {
        httpOnly: true,
        secure: true,
        sameSite: "none",
      });
    }
    res.status(status).json({
      success: false,
      message: status === 401
        ? "Your session expired or is no longer valid. Please sign in again."
        : "Unable to verify your account.",
    });
    return null;
  }
}

function validFoodImage(value: unknown): value is FoodImageInput {
  if (!value || typeof value !== "object") return false;
  const image = value as Record<string, unknown>;
  return typeof image.src === "string" &&
    typeof image.alt === "string" &&
    (image.publicId === undefined ||
      (typeof image.publicId === "string" && /^menumojo\/restaurant-food\/[a-f0-9-]{36}$/i.test(image.publicId)));
}

export function validFood(value: unknown): value is FoodInput {
  if (!value || typeof value !== "object") return false;
  const food = value as Record<string, unknown>;
  return typeof food.name === "string" && food.name.trim().length > 0 &&
    typeof food.description === "string" && food.description.trim().length > 0 &&
    Array.isArray(food.images) && food.images.length > 0 && food.images.length <= 10 &&
    food.images.every(validFoodImage) &&
    typeof food.price === "number" && Number.isFinite(food.price) && food.price >= 0 &&
    typeof food.isVegetarian === "boolean";
}

export function validRestaurantDetails(body: Record<string, unknown>): body is Record<string, unknown> & RestaurantDetailsInput {
  return typeof body.offer === "string" && RESTAURANT_OFFERS.includes(body.offer as RestaurantOffer) &&
    Number.isInteger(body.stocks) && typeof body.stocks === "number" && body.stocks >= 0 &&
    validFood(body.food);
}

export function serializeRestaurant(restaurant: {
  _id: { toString(): string };
  name: string;
  email: string;
  district: string;
  state: string;
  rating: number;
  offer?: string;
  food: FoodInput;
  stocks: number;
  Revenue?: number;
}) {
  return { ...restaurant, Revenue: restaurant.Revenue ?? 0, _id: restaurant._id.toString() };
}
