import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { review } from "../models/reviews.ts";
import { users } from "../models/userauth.ts";
import { restaurants, restaurantMenuItems } from "../models/restaurants.ts";

async function getReviews(req: express.Request, res: express.Response): Promise<void> {
  const param = req.params.id;
  const id = Array.isArray(param) ? param[0] : param;
  if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
    res.status(400).json({ success: false, message: "The menu item ID is invalid." });
    return;
  }

  try {
    const reviews = await review.find({ productId: id })
      .select("username rating comment createdAt")
      .sort({ createdAt: -1 })
      .lean();
    res.json({
      success: true,
      reviews: reviews.map((entry) => ({
        id: entry._id.toString(),
        username: entry.username,
        rating: entry.rating,
        comment: entry.comment,
        createdAt: entry.createdAt,
      })),
    });
  } catch {
    res.status(500).json({ success: false, message: "Unable to load reviews." });
  }
}

async function createReview(req: express.Request, res: express.Response): Promise<void> {
  try {
    const token = req.cookies.authToken;
    if (!token) {
      res.status(401).json({ success: false, message: "Please sign in to submit a review." });
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
    if (typeof decoded === "string" || typeof decoded.email !== "string") {
      res.status(401).json({ success: false, message: "Invalid authentication token." });
      return;
    }

    const param = req.params.id;
    const id = Array.isArray(param) ? param[0] : param;
    const { rating, comment } = req.body ?? {};
    if (
      typeof id !== "string" || !mongoose.isValidObjectId(id) ||
      !Number.isInteger(rating) || rating < 1 || rating > 5 ||
      typeof comment !== "string" || comment.trim().length < 8 || comment.trim().length > 500
    ) {
      res.status(400).json({ success: false, message: "Please provide a valid rating and comment." });
      return;
    }

    const user = await users.findOne({ email: decoded.email }).select("username email").lean();
    if (!user) {
      res.status(401).json({ success: false, message: "User account not found." });
      return;
    }

    const listedRestaurant = await restaurants.findById(id).select("_id").lean();
    const menuItem = listedRestaurant
      ? null
      : await restaurantMenuItems.findById(id).select("_id").lean();
    if (!listedRestaurant && !menuItem) {
      res.status(404).json({ success: false, message: "This menu item could not be found." });
      return;
    }

    const created = await review.create({
      productId: new mongoose.Types.ObjectId(id),
      username: user.username,
      email: user.email,
      rating,
      comment: comment.trim(),
    });
    const [ratingSummary] = await review.aggregate<{ averageRating: number }>([
      { $match: { productId: new mongoose.Types.ObjectId(id) } },
      { $group: { _id: null, averageRating: { $avg: "$rating" } } },
    ]);
    const foodRating = Number((ratingSummary?.averageRating ?? 0).toFixed(1));
    if (listedRestaurant) {
      await restaurants.updateOne({ _id: id }, { $set: { "food.rating": foodRating } });
    } else {
      await restaurantMenuItems.updateOne({ _id: id }, { $set: { "food.rating": foodRating } });
    }

    res.status(201).json({
      success: true,
      foodRating,
      review: {
        id: created._id.toString(),
        username: created.username,
        rating: created.rating,
        comment: created.comment,
        createdAt: created.createdAt,
      },
    });
  } catch (error: unknown) {
    const status = error instanceof jwt.JsonWebTokenError ? 401 : 500;
    res.status(status).json({
      success: false,
      message: status === 401 ? "Invalid or expired authentication token." : "Unable to save your review.",
    });
  }
}

export { createReview, getReviews };
