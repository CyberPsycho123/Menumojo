import express from "express";
import { restaurants, restaurantMenuItems } from "../models/restaurants.ts";
import { review } from "../models/reviews.ts";
import { ownerEmail } from "./restaurantShared.ts";
import { removeStoredImages } from "./restaurantImages.ts";

export default async function deleteRestaurant(req: express.Request, res: express.Response): Promise<void> {
  const email = ownerEmail(req, res);
  if (!email) return;

  try {
    const restaurant = await restaurants.findOne({ email }).select("_id food.images");
    if (!restaurant) {
      res.status(404).json({ success: false, message: "No restaurant is linked to this account yet." });
      return;
    }
    const menuItems = await restaurantMenuItems.find({ email }).select("_id food.images").lean();
    const productIds = [restaurant._id, ...menuItems.map((item) => item._id)];
    await Promise.all([
      restaurants.deleteOne({ _id: restaurant._id }),
      restaurantMenuItems.deleteMany({ email }),
      review.deleteMany({ productId: { $in: productIds } }),
    ]);
    await Promise.all([
      removeStoredImages(restaurant.food.images),
      ...menuItems.map((item) => removeStoredImages(item.food.images)),
    ]);
    res.json({ success: true, message: "Your restaurant listing was removed." });
  } catch {
    res.status(500).json({ success: false, message: "Unable to remove your restaurant listing." });
  }
}
