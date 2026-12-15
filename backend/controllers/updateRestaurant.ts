import express from "express";
import { restaurants } from "../models/restaurants.ts";
import { ownerEmail, ownerRestaurantDetails, serializeRestaurant, validRestaurantDetails } from "./restaurantShared.ts";
import { attachUploadedImages, removeCreatedImages, removeStoredImages, restaurantRequestBody } from "./restaurantImages.ts";

export default async function updateRestaurant(req: express.Request, res: express.Response): Promise<void> {
  const email = ownerEmail(req, res);
  if (!email) return;

  const uploaded = await attachUploadedImages(restaurantRequestBody(req), (req.files as Express.Multer.File[] | undefined) ?? []);
  if (!uploaded || !validRestaurantDetails(uploaded.body)) {
    if (uploaded) await removeCreatedImages(uploaded.createdPaths);
    res.status(400).json({ success: false, message: "Restaurant details are invalid." });
    return;
  }
  const body = uploaded.body;

  try {
    const owner = await ownerRestaurantDetails(email);
    if (!owner) {
      await removeCreatedImages(uploaded.createdPaths);
      res.status(404).json({ success: false, message: "Your owner profile could not be found." });
      return;
    }
    const previous = await restaurants.findOne({ email }).select("food.images").lean();
    const restaurant = await restaurants.findOneAndUpdate(
      { email },
      { $set: { name: owner.restaurant_name, district: owner.district, state: owner.state, offer: body.offer, food: body.food, stocks: body.stocks } },
      { new: true, runValidators: true },
    ).lean();
    if (!restaurant) {
      await removeCreatedImages(uploaded.createdPaths);
      res.status(404).json({ success: false, message: "No restaurant is linked to this account yet." });
      return;
    }
    const currentImageSources = new Set(restaurant.food.images.map((image) => image.src));
    await removeStoredImages((previous?.food.images ?? []).filter((image) => !currentImageSources.has(image.src)));
    res.json({ success: true, restaurant: serializeRestaurant(restaurant) });
  } catch (error: unknown) {
    await removeCreatedImages(uploaded.createdPaths);
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      res.status(409).json({ success: false, message: "A restaurant with that name already exists." });
      return;
    }
    res.status(500).json({ success: false, message: "Unable to save your restaurant changes." });
  }
}
