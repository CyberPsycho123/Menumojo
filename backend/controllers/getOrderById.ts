import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { orders } from "../models/orders.ts";

export default async function getOrderById(req: express.Request, res: express.Response): Promise<void> {
  try {
    const token = req.cookies.authToken;
    if (!token) {
      res.status(401).json({ success: false, message: "Please sign in to view your orders." });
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

    const order = await orders.findOne({ _id: req.params.id, email: decoded.email }).lean();
    if (!order) {
      res.status(404).json({ success: false, message: "Order not found." });
      return;
    }

    res.json({
      success: true,
      order: {
        _id: order._id.toString(),
        restaurant: order.restaurant,
        username: order.username,
        phonenumber: order.phonenumber,
        image: order.image,
        placedAt: order.placedAt,
        status: order.status,
        items: order.items,
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        platformFee: order.platformFee,
        tax: order.tax,
        total: order.total,
        paymentMethod: order.paymentMethod,
        deliveryAddress: order.deliveryAddress,
      },
    });
  } catch (error: unknown) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ success: false, message: "Invalid or expired authentication token." });
      return;
    }
    res.status(500).json({ success: false, message: "Unable to load order details." });
  }
}
