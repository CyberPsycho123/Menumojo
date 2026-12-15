import express from "express";
import mongoose from "mongoose";
import { orders } from "../models/orders.ts";
import { restaurants } from "../models/restaurants.ts";
import { ownerEmail } from "./restaurantShared.ts";

export default async function approveRestaurantOrder(req: express.Request, res: express.Response): Promise<void> {
  const email = ownerEmail(req, res);
  if (!email) return;

  const orderParam = req.params.id;
  const orderId = Array.isArray(orderParam) ? orderParam[0] : orderParam;
  if (!mongoose.isValidObjectId(orderId)) {
    res.status(400).json({ success: false, message: "Order ID is invalid." });
    return;
  }

  try {
    const restaurant = await restaurants.findOne({ email }).select("name").lean();
    if (!restaurant) {
      res.status(404).json({ success: false, message: "Your restaurant listing could not be found." });
      return;
    }

    const order = await orders.findOneAndUpdate(
      { _id: orderId, restaurant: restaurant.name, status: "Preparing", deliveryPersonId: { $exists: true, $ne: null } },
      { $set: { status: "On the way" } },
      { new: true, runValidators: true },
    ).select("_id status").lean();

    if (!order) {
      const existingOrder = await orders.findOne({ _id: orderId, restaurant: restaurant.name }).select("status deliveryPersonId").lean();
      if (!existingOrder) {
        res.status(404).json({ success: false, message: "Order not found for your restaurant." });
        return;
      }
      if (existingOrder.status === "Preparing" && !existingOrder.deliveryPersonId) {
        res.status(409).json({ success: false, message: "Assign a free delivery person before approving this order." });
        return;
      }
      res.status(409).json({ success: false, message: `This order is already ${existingOrder.status}.` });
      return;
    }

    res.json({ success: true, order: { _id: order._id.toString(), status: order.status } });
  } catch {
    res.status(500).json({ success: false, message: "Unable to approve this order." });
  }
}
