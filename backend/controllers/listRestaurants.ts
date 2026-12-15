import express from "express";
import { restaurants, restaurantMenuItems } from "../models/restaurants.ts";

const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;

function parsePositiveInteger(value: unknown, fallback: number): number | null {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export default async function listRestaurants(
  req: express.Request,
  res: express.Response,
): Promise<void> {
  const page = parsePositiveInteger(req.query.page, 1);
  const limit = parsePositiveInteger(req.query.limit, DEFAULT_PAGE_SIZE);
  if (page === null || limit === null || limit > MAX_PAGE_SIZE) {
    res.status(400).json({
      success: false,
      message: `page must be a positive integer and limit must be between 1 and ${MAX_PAGE_SIZE}.`,
    });
    return;
  }

  const skip = (page - 1) * limit;
  if (!Number.isSafeInteger(skip)) {
    res.status(400).json({ success: false, message: "Requested page is too large." });
    return;
  }

  try {
    const [restaurantCount, menuItemCount] = await Promise.all([
      restaurants.countDocuments(),
      restaurantMenuItems.countDocuments(),
    ]);
    const total = restaurantCount + menuItemCount;
    const restaurantOffset = Math.min(skip, restaurantCount);
    const restaurantLimit = Math.max(0, Math.min(limit, restaurantCount - restaurantOffset));
    const menuOffset = Math.max(0, skip - restaurantCount);
    const menuLimit = limit - restaurantLimit;

    const [restaurantRecords, menuItems] = await Promise.all([
      restaurantLimit > 0
        ? restaurants.find()
            .select("name district state rating offer food stocks")
            .sort({ _id: 1 })
            .skip(restaurantOffset)
            .limit(restaurantLimit)
            .lean()
        : Promise.resolve([]),
      menuLimit > 0
        ? restaurantMenuItems.find()
            .select("restaurantId offer food stocks")
            .sort({ _id: 1 })
            .skip(menuOffset)
            .limit(menuLimit)
            .lean()
        : Promise.resolve([]),
    ]);

    const restaurantIds = [...new Set(menuItems.map((item) => item.restaurantId.toString()))];
    const parentRestaurants = restaurantIds.length > 0
      ? await restaurants.find({ _id: { $in: restaurantIds } })
          .select("name district state rating")
          .lean()
      : [];
    const restaurantsById = new Map(parentRestaurants.map((restaurant) => [restaurant._id.toString(), restaurant]));
    const menuItemListings = menuItems.flatMap((item) => {
      const restaurant = restaurantsById.get(item.restaurantId.toString());
      return restaurant ? [{
        _id: item._id.toString(),
        name: restaurant.name,
        district: restaurant.district,
        state: restaurant.state,
        rating: restaurant.rating,
        offer: item.offer,
        food: item.food,
        stocks: item.stocks,
      }] : [];
    });

    res.json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      restaurants: [
        ...restaurantRecords.map((restaurant) => ({ ...restaurant, _id: restaurant._id.toString() })),
        ...menuItemListings,
      ],
    });
  } catch {
    res.status(500).json({ success: false, message: "Unable to load restaurants." });
  }
}
