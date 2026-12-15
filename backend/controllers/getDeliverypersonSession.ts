import express from "express";
import jwt from "jsonwebtoken";
import { delivary } from "../models/delivary.ts";
import { orders } from "../models/orders.ts";

export default async function getDeliverypersonSession(req: express.Request, res: express.Response): Promise<void> {
  const jwtSecret = process.env.JWT_SECRET;
  const token = req.cookies?.deliveryPersonToken;
  if (!jwtSecret || !token) {
    res.status(401).json({ success: false, message: "Sign in to view your delivery assignments." });
    return;
  }

  try {
    const session = jwt.verify(token, jwtSecret);
    if (typeof session === "string" || session.role !== "deliveryperson" || typeof session.sub !== "string" || typeof session.email !== "string") {
      res.status(401).json({ success: false, message: "Your delivery session is invalid. Please sign in again." });
      return;
    }

    const person = await delivary.findOne({ _id: session.sub, email: session.email }).select("_id username email").lean();
    if (!person) {
      res.clearCookie("deliveryPersonToken", { httpOnly: true, secure: true, sameSite: "none" });
      res.status(401).json({ success: false, message: "Your delivery account is no longer available." });
      return;
    }

    const assignedOrders = await orders.find({ deliveryPersonId: person._id }).sort({ placedAt: -1 }).lean();
    res.json({
      success: true,
      person: { username: person.username, email: person.email },
      orders: assignedOrders.map((order) => ({
        _id: order._id.toString(),
        placedAt: order.placedAt,
        status: order.status,
        restaurant: order.restaurant,
        customerName: order.username,
        customerPhone: order.phonenumber,
        items: order.items.map((item) => ({ name: item.name, quantity: item.quantity })),
        total: order.total,
        deliveryAddress: order.deliveryAddress,
        paymentMethod: order.paymentMethod,
      })),
    });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      res.clearCookie("deliveryPersonToken", { httpOnly: true, secure: true, sameSite: "none" });
      res.status(401).json({ success: false, message: "Your delivery session expired. Please sign in again." });
      return;
    }
    res.status(500).json({ success: false, message: "Unable to restore your delivery session." });
  }
}
