import express from "express";
import { restaurants } from "../models/restaurants.ts";
import { creditDeliveredOrderRevenue } from "./creditDeliveredOrderRevenue.ts";
import { ownerEmail, serializeRestaurant } from "./restaurantShared.ts";

export default async function getRestaurant(req: express.Request, res: express.Response): Promise<void> {
  const email = ownerEmail(req, res);
  if (!email) return;

  try {
    let restaurant = await restaurants.findOne({ email }).lean();
    if (restaurant) {
      await creditDeliveredOrderRevenue({ _id: restaurant._id, name: restaurant.name });
      restaurant = await restaurants.findById(restaurant._id).lean();
    }
    res.json({ success: true, restaurant: restaurant ? serializeRestaurant(restaurant) : null });
  } catch {
    res.status(500).json({ success: false, message: "Unable to load your restaurant." });
  }
}
