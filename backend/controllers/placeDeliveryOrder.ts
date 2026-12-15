import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { orders } from "../models/orders.ts";
import { restaurants } from "../models/restaurants.ts";

type RevenueOrder = {
  _id: mongoose.Types.ObjectId;
  restaurant: string;
  subtotal: number;
  status: string;
  revenueCredited?: boolean;
};

function deliverySuccess(res: express.Response, orderId: string): void {
  res.json({ success: true, order: { _id: orderId, status: "Delivered" } });
}

export default async function placeDeliveryOrder(req: express.Request, res: express.Response): Promise<void> {
  const jwtSecret = process.env.JWT_SECRET;
  const token = req.cookies?.deliveryPersonToken;
  const orderId = req.params.orderId;

  if (!jwtSecret || !token) {
    res.status(401).json({ success: false, message: "Sign in before updating this delivery." });
    return;
  }
  if (!mongoose.isValidObjectId(orderId)) {
    res.status(400).json({ success: false, message: "This order ID is not valid." });
    return;
  }

  let claimedOrder: RevenueOrder | null = null;
  let previousStatus: string | null = null;

  try {
    const session = jwt.verify(token, jwtSecret);
    if (typeof session === "string" || session.role !== "deliveryperson" || typeof session.sub !== "string") {
      res.status(403).json({ success: false, message: "A verified delivery session is required." });
      return;
    }

    const activeOrder = await orders.findOneAndUpdate(
      {
        _id: orderId,
        deliveryPersonId: session.sub,
        status: { $in: ["Preparing", "On the way"] },
        revenueCredited: { $ne: true },
      },
      { $set: { status: "Delivered", revenueCredited: true } },
      { new: false, runValidators: true },
    ).select("_id restaurant subtotal status revenueCredited").lean();

    if (activeOrder) {
      claimedOrder = activeOrder as RevenueOrder;
      previousStatus = activeOrder.status;
    } else {
      const deliveredOrder = await orders.findOne({ _id: orderId, deliveryPersonId: session.sub, status: "Delivered" })
        .select("_id restaurant subtotal status revenueCredited")
        .lean();
      if (!deliveredOrder) {
        const assignedOrder = await orders.findOne({ _id: orderId, deliveryPersonId: session.sub }).select("status").lean();
        if (!assignedOrder) {
          res.status(404).json({ success: false, message: "This order is not assigned to your delivery account." });
          return;
        }
        res.status(409).json({ success: false, message: `This order cannot be marked delivered from its current status (${assignedOrder.status}).` });
        return;
      }

      if (deliveredOrder.revenueCredited) {
        deliverySuccess(res, deliveredOrder._id.toString());
        return;
      }

      const uncreditedDeliveredOrder = await orders.findOneAndUpdate(
        { _id: orderId, deliveryPersonId: session.sub, status: "Delivered", revenueCredited: { $ne: true } },
        { $set: { revenueCredited: true } },
        { new: false, runValidators: true },
      ).select("_id restaurant subtotal status revenueCredited").lean();

      if (!uncreditedDeliveredOrder) {
        const latestOrder = await orders.findOne({ _id: orderId, deliveryPersonId: session.sub }).select("_id status revenueCredited").lean();
        if (latestOrder?.status === "Delivered" && latestOrder.revenueCredited) {
          deliverySuccess(res, latestOrder._id.toString());
          return;
        }
        res.status(409).json({ success: false, message: "This order is being updated. Please try again." });
        return;
      }
      claimedOrder = uncreditedDeliveredOrder as RevenueOrder;
    }

    const revenueResult = await restaurants.updateOne(
      { name: claimedOrder.restaurant },
      { $inc: { Revenue: claimedOrder.subtotal } },
    );

    if (revenueResult.matchedCount !== 1) {
      await orders.updateOne(
        { _id: claimedOrder._id, revenueCredited: true },
        { $set: { revenueCredited: false, ...(previousStatus ? { status: previousStatus } : {}) } },
      );
      res.status(404).json({ success: false, message: "The restaurant for this order could not be found." });
      return;
    }

    deliverySuccess(res, claimedOrder._id.toString());
  } catch (error) {
    if (claimedOrder) {
      await orders.updateOne(
        { _id: claimedOrder._id, revenueCredited: true },
        { $set: { revenueCredited: false, ...(previousStatus ? { status: previousStatus } : {}) } },
      ).catch(() => undefined);
    }
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ success: false, message: "Your delivery session expired. Please sign in again." });
      return;
    }
    res.status(500).json({ success: false, message: "Unable to update this delivery right now." });
  }
}
