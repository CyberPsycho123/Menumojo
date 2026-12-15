import mongoose from "mongoose";
import { orders } from "../models/orders.ts";
import { restaurants } from "../models/restaurants.ts";

export async function creditDeliveredOrderRevenue(restaurant: { _id: mongoose.Types.ObjectId; name: string }): Promise<void> {
  const uncreditedOrders = await orders.find({
    restaurant: restaurant.name,
    status: "Delivered",
    revenueCredited: { $ne: true },
  }).select("_id subtotal").lean();

  for (const order of uncreditedOrders) {
    const claim = await orders.updateOne(
      { _id: order._id, restaurant: restaurant.name, status: "Delivered", revenueCredited: { $ne: true } },
      { $set: { revenueCredited: true } },
    );
    if (claim.modifiedCount !== 1) continue;

    try {
      const increment = await restaurants.updateOne(
        { _id: restaurant._id },
        { $inc: { Revenue: order.subtotal } },
      );
      if (increment.matchedCount !== 1) throw new Error("Restaurant revenue could not be updated.");
    } catch (error) {
      await orders.updateOne(
        { _id: order._id, revenueCredited: true },
        { $set: { revenueCredited: false } },
      ).catch(() => undefined);
      throw error;
    }
  }
}
