import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { orders, type Order } from "../models/orders.ts";
import { restaurants, restaurantMenuItems } from "../models/restaurants.ts";

type CancelledOrder = Pick<Order, "status" | "items" | "productId"> & {
  _id: mongoose.Types.ObjectId;
};

export default async function cancelOrder(req: express.Request, res: express.Response): Promise<void> {
  let cancelledOrder: CancelledOrder | null = null;
  try {
    const token = req.cookies.authToken;
    if (!token) {
      res.status(401).json({ success: false, message: "Please sign in to cancel this order." });
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
    if (typeof decoded === "string" || typeof decoded.email !== "string") {
      res.status(401).json({ success: false, message: "Invalid authentication token." });
      return;
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400).json({ success: false, message: "Order ID is invalid." });
      return;
    }

    cancelledOrder = await orders.findOneAndUpdate(
      {
        _id: req.params.id,
        email: decoded.email,
        status: { $in: ["Preparing", "On the way"] },
      },
      { $set: { status: "Cancelled" } },
      { new: false },
    ).lean() as CancelledOrder | null;

    if (!cancelledOrder) {
      const existingOrder = await orders.findOne({ _id: req.params.id, email: decoded.email }).select("_id status").lean();
      if (!existingOrder) {
        res.status(404).json({ success: false, message: "Order not found." });
        return;
      }
      res.status(409).json({ success: false, message: "This order can no longer be cancelled." });
      return;
    }

    if (cancelledOrder.productId) {
      const quantity = cancelledOrder.items.reduce((total, item) => total + item.quantity, 0);
      const filter = { _id: cancelledOrder.productId };
      const update = { $inc: { stocks: quantity } };
      let stockUpdate = await restaurants.updateOne(filter, update);
      if (stockUpdate.matchedCount === 0) stockUpdate = await restaurantMenuItems.updateOne(filter, update);
      if (stockUpdate.matchedCount !== 1) {
        throw new Error("The menu item was removed before its stock could be restored.");
      }
    }

    res.json({
      success: true,
      order: { _id: cancelledOrder._id.toString(), status: "Cancelled" },
    });
  } catch (error: unknown) {
    if (cancelledOrder) {
      await orders.updateOne(
        { _id: cancelledOrder._id, status: "Cancelled" },
        { $set: { status: cancelledOrder.status } },
      ).catch(() => undefined);
    }
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ success: false, message: "Invalid or expired authentication token." });
      return;
    }
    res.status(500).json({ success: false, message: "Unable to cancel this order." });
  }
}
