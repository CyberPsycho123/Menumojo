import express from "express";
import mongoose from "mongoose";
import { restaurants } from "../models/restaurants.ts";
import { ownerEmail, ownerRestaurantDetails, serializeRestaurant, validRestaurantDetails } from "./restaurantShared.ts";
import { attachUploadedImages, removeCreatedImages, restaurantRequestBody } from "./restaurantImages.ts";

export default async function createRestaurant(req: express.Request, res: express.Response): Promise<void> {
  const email = ownerEmail(req, res);
  if (!email) return;

  const draft = restaurantRequestBody(req);
  const uploaded = await attachUploadedImages(draft, (req.files as Express.Multer.File[] | undefined) ?? []);
  if (!uploaded || !validRestaurantDetails(uploaded.body)) {
    if (uploaded) await removeCreatedImages(uploaded.createdPaths);
    res.status(400).json({ success: false, message: "Restaurant details are invalid." });
    return;
  }
  const body = uploaded.body;
  let createdRestaurantId: mongoose.Types.ObjectId | undefined;

  try {
    const existing = await restaurants.findOne({ email }).select("_id");
    if (existing) {
      await removeCreatedImages(uploaded.createdPaths);
      res.status(409).json({ success: false, message: "A restaurant is already linked to this account." });
      return;
    }

    const owner = await ownerRestaurantDetails(email);
    if (!owner) {
      await removeCreatedImages(uploaded.createdPaths);
      res.status(404).json({ success: false, message: "Your owner profile could not be found." });
      return;
    }

    const restaurant = await restaurants.create({
      email,
      name: owner.restaurant_name,
      district: owner.district,
      state: owner.state,
      rating: 0,
      offer: body.offer,
      food: body.food,
      stocks: body.stocks,
    });
    createdRestaurantId = restaurant._id;

    res.status(201).json({ success: true, restaurant: serializeRestaurant(restaurant) });
  } catch (error: unknown) {
    const cleanup = [removeCreatedImages(uploaded.createdPaths)];
    if (createdRestaurantId) cleanup.push(restaurants.deleteOne({ _id: createdRestaurantId }).then(() => undefined));
    await Promise.allSettled(cleanup);
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      res.status(409).json({ success: false, message: "A restaurant with that name already exists." });
      return;
    }
    res.status(500).json({ success: false, message: "Unable to create your restaurant." });
  }
}
