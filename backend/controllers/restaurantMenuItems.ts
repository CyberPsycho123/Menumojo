import express from "express";
import mongoose from "mongoose";
import { restaurants, restaurantMenuItems } from "../models/restaurants.ts";
import { review } from "../models/reviews.ts";
import { ownerEmail, validRestaurantDetails } from "./restaurantShared.ts";
import { attachUploadedImages, removeCreatedImages, removeStoredImages, restaurantRequestBody } from "./restaurantImages.ts";

export async function getRestaurantMenuItems(req: express.Request, res: express.Response): Promise<void> {
  const email = ownerEmail(req, res);
  if (!email) return;
  try {
    const items = await restaurantMenuItems.find({ email }).lean();
    res.json({ success: true, items: items.map((item) => ({ ...item, _id: item._id.toString(), restaurantId: item.restaurantId.toString() })) });
  } catch {
    res.status(500).json({ success: false, message: "Unable to load your menu items." });
  }
}

export async function createRestaurantMenuItem(req: express.Request, res: express.Response): Promise<void> {
  const email = ownerEmail(req, res);
  if (!email) return;
  const uploaded = await attachUploadedImages(restaurantRequestBody(req), (req.files as Express.Multer.File[] | undefined) ?? []);
  if (!uploaded || !validRestaurantDetails(uploaded.body)) {
    if (uploaded) await removeCreatedImages(uploaded.createdPaths);
    res.status(400).json({ success: false, message: "Menu item details are invalid." });
    return;
  }
  try {
    const restaurant = await restaurants.findOne({ email }).select("_id").lean();
    if (!restaurant) {
      await removeCreatedImages(uploaded.createdPaths);
      res.status(409).json({ success: false, message: "Create your restaurant listing before adding menu items." });
      return;
    }
    const item = await restaurantMenuItems.create({ ...uploaded.body, email, restaurantId: restaurant._id });
    res.status(201).json({ success: true, item: { ...item.toObject(), _id: item._id.toString(), restaurantId: item.restaurantId.toString() } });
  } catch {
    await removeCreatedImages(uploaded.createdPaths);
    res.status(500).json({ success: false, message: "Unable to add this menu item." });
  }
}

export async function updateRestaurantMenuItem(req: express.Request, res: express.Response): Promise<void> {
  const email = ownerEmail(req, res);
  if (!email) return;
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ success: false, message: "Menu item ID is invalid." });
    return;
  }
  const uploaded = await attachUploadedImages(restaurantRequestBody(req), (req.files as Express.Multer.File[] | undefined) ?? []);
  if (!uploaded || !validRestaurantDetails(uploaded.body)) {
    if (uploaded) await removeCreatedImages(uploaded.createdPaths);
    res.status(400).json({ success: false, message: "Menu item details are invalid." });
    return;
  }
  try {
    const previous = await restaurantMenuItems.findOne({ _id: req.params.id, email }).select("food.images").lean();
    if (!previous) {
      await removeCreatedImages(uploaded.createdPaths);
      res.status(404).json({ success: false, message: "Menu item not found." });
      return;
    }
    const item = await restaurantMenuItems.findOneAndUpdate(
      { _id: req.params.id, email },
      { $set: uploaded.body },
      { new: true, runValidators: true },
    ).lean();
    if (!item) {
      await removeCreatedImages(uploaded.createdPaths);
      res.status(404).json({ success: false, message: "Menu item not found." });
      return;
    }
    const currentSources = new Set(item.food.images.map((image) => image.src));
    await removeStoredImages((previous.food.images ?? []).filter((image) => !currentSources.has(image.src)));
    res.json({ success: true, item: { ...item, _id: item._id.toString(), restaurantId: item.restaurantId.toString() } });
  } catch {
    await removeCreatedImages(uploaded.createdPaths);
    res.status(500).json({ success: false, message: "Unable to save this menu item." });
  }
}

export async function deleteRestaurantMenuItem(req: express.Request, res: express.Response): Promise<void> {
  const email = ownerEmail(req, res);
  if (!email) return;
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ success: false, message: "Menu item ID is invalid." });
    return;
  }
  try {
    const item = await restaurantMenuItems.findOneAndDelete({ _id: req.params.id, email }).select("food.images");
    if (!item) {
      res.status(404).json({ success: false, message: "Menu item not found." });
      return;
    }
    await review.deleteMany({ productId: item._id });
    await removeStoredImages(item.food.images);
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, message: "Unable to remove this menu item." });
  }
}
