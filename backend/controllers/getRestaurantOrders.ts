import express from "express";
import { orders } from "../models/orders.ts";
import { delivary } from "../models/delivary.ts";
import { restaurants } from "../models/restaurants.ts";
import { users } from "../models/userauth.ts";
import { ownerEmail } from "./restaurantShared.ts";

export default async function getRestaurantOrders(req: express.Request, res: express.Response): Promise<void> {
  const email = ownerEmail(req, res);
  if (!email) return;

  try {
    const restaurant = await restaurants.findOne({ email }).select("_id name").lean();
    if (!restaurant) {
      res.json({ success: true, restaurant: null, orders: [] });
      return;
    }

    const restaurantOrders = await orders.find({ restaurant: restaurant.name })
      .select("_id email restaurant username phonenumber image placedAt status items subtotal deliveryFee platformFee tax total paymentMethod deliveryAddress deliveryPersonId")
      .sort({ placedAt: -1 })
      .lean();
    const missingContactEmails = [...new Set(restaurantOrders
      .filter((order) => !order.username || !order.phonenumber)
      .map((order) => order.email))];
    const customerProfiles = missingContactEmails.length
      ? await users.find({ email: { $in: missingContactEmails } }).select("email username phonenumber").lean()
      : [];
    const customerByEmail = new Map(customerProfiles.map((customer) => [customer.email, customer]));
    const deliveryPeople = await delivary.find({ restaurantId: restaurant._id }).lean();
    const busyPersonIds = new Set(
      restaurantOrders
        .filter((order) => ["Preparing", "On the way"].includes(order.status) && order.deliveryPersonId)
        .map((order) => order.deliveryPersonId!.toString()),
    );

    res.json({
      success: true,
      restaurant: restaurant.name,
      deliveryPeople: deliveryPeople.map((person) => ({
        _id: person._id.toString(),
        username: person.username,
        email: person.email,
        phone: person.phonenumber,
        availability: busyPersonIds.has(person._id.toString()) ? "busy" : "free",
      })),
      orders: restaurantOrders.map((order) => ({
        ...order,
        _id: order._id.toString(),
        username: order.username ?? customerByEmail.get(order.email)?.username ?? "Customer",
        phonenumber: order.phonenumber ?? customerByEmail.get(order.email)?.phonenumber ?? "",
        deliveryPersonId: order.deliveryPersonId?.toString() ?? null,
      })),
    });
  } catch {
    res.status(500).json({ success: false, message: "Unable to load restaurant orders." });
  }
}
