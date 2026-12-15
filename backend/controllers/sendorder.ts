import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { orders } from "../models/orders.ts";
import { restaurants, restaurantMenuItems } from "../models/restaurants.ts";
import { users } from "../models/userauth.ts";

type SubmittedOrderItem = {
  name: string;
  quantity: number;
  unitPrice: number;
};

type StockReservation = {
  productId: string;
  collection: "restaurants" | "restaurantMenuItems";
  quantity: number;
};

function isOrderItem(value: unknown): value is SubmittedOrderItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.name === "string" && item.name.trim().length > 0 &&
    typeof item.quantity === "number" && Number.isInteger(item.quantity) &&
    item.quantity >= 1 && item.quantity <= 10 &&
    typeof item.unitPrice === "number" && Number.isFinite(item.unitPrice) &&
    item.unitPrice >= 0
  );
}

async function restoreStock(reservation: StockReservation): Promise<void> {
  const filter = { _id: reservation.productId };
  const update = { $inc: { stocks: reservation.quantity } };
  if (reservation.collection === "restaurants") {
    await restaurants.updateOne(filter, update);
  } else {
    await restaurantMenuItems.updateOne(filter, update);
  }
}

async function sendorder(req: express.Request, res: express.Response): Promise<void> {
  let reservation: StockReservation | null = null;
  try {
    const token = req.cookies.authToken;
    if (!token) {
      res.status(401).json({ success: false, message: "Please sign in to place an order." });
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
    if (typeof decoded === "string" || typeof decoded.email !== "string") {
      res.status(401).json({ success: false, message: "Invalid authentication token." });
      return;
    }

    const { productId, items, deliveryFee, platformFee, paymentMethod } = req.body ?? {};
    if (
      typeof productId !== "string" || !mongoose.isValidObjectId(productId) ||
      !Array.isArray(items) || items.length !== 1 || !items.every(isOrderItem) ||
      typeof deliveryFee !== "number" || !Number.isFinite(deliveryFee) || deliveryFee < 0 ||
      typeof platformFee !== "number" || !Number.isFinite(platformFee) || platformFee < 0 ||
      !["Cash on delivery", "Pay online"].includes(paymentMethod)
    ) {
      res.status(400).json({ success: false, message: "Order details are invalid." });
      return;
    }

    const submittedItem = items[0] as SubmittedOrderItem;
    const user = await users.findOne({ email: decoded.email }).select("email username phonenumber address district state pincode");
    if (!user) {
      res.status(401).json({ success: false, message: "User account not found." });
      return;
    }

    const baseProduct = await restaurants.findById(productId).select("name food stocks").lean();
    let restaurantName: string;
    let foodName: string;
    let unitPrice: number;
    let image: string;
    let collection: StockReservation["collection"];

    if (baseProduct) {
      restaurantName = baseProduct.name;
      foodName = baseProduct.food.name;
      unitPrice = baseProduct.food.price;
      image = baseProduct.food.images[0]?.src ?? "";
      collection = "restaurants";
    } else {
      const menuItem = await restaurantMenuItems.findById(productId).select("restaurantId food stocks").lean();
      if (!menuItem) {
        res.status(404).json({ success: false, message: "This menu item is no longer available." });
        return;
      }
      const parentRestaurant = await restaurants.findById(menuItem.restaurantId).select("name").lean();
      if (!parentRestaurant) {
        res.status(404).json({ success: false, message: "This restaurant is no longer available." });
        return;
      }
      restaurantName = parentRestaurant.name;
      foodName = menuItem.food.name;
      unitPrice = menuItem.food.price;
      image = menuItem.food.images[0]?.src ?? "";
      collection = "restaurantMenuItems";
    }

    if (submittedItem.name.trim() !== foodName || submittedItem.unitPrice !== unitPrice) {
      res.status(409).json({ success: false, message: "The menu item changed. Refresh the page and try again." });
      return;
    }

    const inventoryFilter = {
      _id: productId,
      stocks: { $gte: submittedItem.quantity },
      "food.name": foodName,
      "food.price": unitPrice,
    };
    const inventoryUpdate = { $inc: { stocks: -submittedItem.quantity } };
    const updatedProduct = collection === "restaurants"
      ? await restaurants.findOneAndUpdate(inventoryFilter, inventoryUpdate, { new: true }).select("_id")
      : await restaurantMenuItems.findOneAndUpdate(inventoryFilter, inventoryUpdate, { new: true }).select("_id");
    if (!updatedProduct) {
      res.status(409).json({ success: false, message: "Not enough stock is available for this item." });
      return;
    }
    reservation = { productId, collection, quantity: submittedItem.quantity };

    const subtotal = submittedItem.quantity * unitPrice;
    const tax = 0;
    const order = await orders.create({
      email: user.email,
      username: user.username,
      phonenumber: user.phonenumber,
      productId: new mongoose.Types.ObjectId(productId),
      restaurant: restaurantName,
      image,
      placedAt: new Date(),
      status: "Preparing",
      items: [{ name: foodName, quantity: submittedItem.quantity, unitPrice }],
      subtotal,
      deliveryFee,
      platformFee,
      tax,
      total: subtotal + deliveryFee + platformFee + tax,
      paymentMethod,
      deliveryAddress: [user.address, user.district, user.state, user.pincode].filter(Boolean).join(", "),
    });
    reservation = null;

    res.status(201).json({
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
    if (reservation) {
      await restoreStock(reservation).catch(() => undefined);
    }
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ success: false, message: "Invalid or expired authentication token." });
      return;
    }
    res.status(500).json({ success: false, message: "Unable to place your order." });
  }
}

export default sendorder;
