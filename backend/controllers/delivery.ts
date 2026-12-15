import express from "express";
import mongoose from "mongoose";
import { orders } from "../models/orders.ts";
import { delivary } from "../models/delivary.ts";
import { restaurants } from "../models/restaurants.ts";
import { ownerEmail } from "./restaurantShared.ts";

type DeliveryPersonInput = { username: string; email: string; phone: string };

function parseDeliveryPerson(value: unknown): DeliveryPersonInput | null {
  if (!value || typeof value !== "object") return null;
  const body = value as Record<string, unknown>;
  if (
    typeof body.username !== "string" || body.username.trim().length < 3 || body.username.trim().length > 30 ||
    typeof body.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()) || body.email.trim().length > 60 ||
      typeof body.phone !== "string" || !/^[6-9]\d{9}$/.test(body.phone.trim())
  ) return null;
  return { username: body.username.trim(), email: body.email.trim().toLowerCase(), phone: body.phone.trim() };
}

export async function getDeliveryDashboard(req: express.Request, res: express.Response): Promise<void> {
  const email = ownerEmail(req, res);
  if (!email) return;
  try {
    const restaurant = await restaurants.findOne({ email }).select("_id name").lean();
    if (!restaurant) {
      res.status(404).json({ success: false, message: "Your restaurant listing could not be found." });
      return;
    }
    const restaurantOrders = await orders.find({ restaurant: restaurant.name })
      .select("_id placedAt status items total deliveryAddress deliveryPersonId")
      .sort({ placedAt: -1 })
      .lean();
    const people = await delivary.find({ restaurantId: restaurant._id }).lean();
    const personNameById = new Map(people.map((person) => [person._id.toString(), person.username]));
    res.json({
      success: true,
      people: people.map((person) => ({
        _id: person._id.toString(), username: person.username, email: person.email, phone: person.phonenumber,
      })),
      orders: restaurantOrders.map((order) => ({
        ...order,
        _id: order._id.toString(),
        deliveryPersonId: order.deliveryPersonId?.toString() ?? null,
        deliveryPersonName: order.deliveryPersonId ? personNameById.get(order.deliveryPersonId.toString()) ?? null : null,
      })),
    });
  } catch {
    res.status(500).json({ success: false, message: "Unable to load delivery information." });
  }
}

export async function createDeliveryPerson(req: express.Request, res: express.Response): Promise<void> {
  const email = ownerEmail(req, res);
  if (!email) return;
  const personInput = parseDeliveryPerson(req.body);
  if (!personInput) {
    res.status(400).json({ success: false, message: "Enter a username, valid email address, and 10-digit mobile number." });
    return;
  }
  try {
    const restaurant = await restaurants.findOne({ email }).select("_id").lean();
    if (!restaurant) {
      res.status(404).json({ success: false, message: "Your restaurant listing could not be found." });
      return;
    }
    if (await delivary.exists({ restaurantId: restaurant._id, phonenumber: personInput.phone })) {
      res.status(409).json({ success: false, message: "A delivery person with this mobile number already exists." });
      return;
    }
    const person = await delivary.create({
      restaurantId: restaurant._id,
      username: personInput.username,
      email: personInput.email,
      phonenumber: personInput.phone,
    });
    res.status(201).json({ success: true, person: { _id: person._id.toString(), username: person.username, email: person.email, phone: person.phonenumber } });
  } catch {
    res.status(500).json({ success: false, message: "Unable to add this delivery person." });
  }
}

export async function updateDeliveryPerson(req: express.Request, res: express.Response): Promise<void> {
  const email = ownerEmail(req, res);
  if (!email) return;
  const personParam = req.params.personId;
  const personId = Array.isArray(personParam) ? personParam[0] : personParam;
  const personInput = parseDeliveryPerson(req.body);
  if (!mongoose.isValidObjectId(personId) || !personInput) {
    res.status(400).json({ success: false, message: "Delivery person details are invalid." });
    return;
  }
  try {
    const restaurant = await restaurants.findOne({ email }).select("_id").lean();
    if (!restaurant) {
      res.status(404).json({ success: false, message: "Your restaurant listing could not be found." });
      return;
    }
    if (await delivary.exists({ restaurantId: restaurant._id, _id: { $ne: personId }, phonenumber: personInput.phone })) {
      res.status(409).json({ success: false, message: "A delivery person with this mobile number already exists." });
      return;
    }
    const person = await delivary.findOne({ _id: personId, restaurantId: restaurant._id });
    if (!person) {
      res.status(404).json({ success: false, message: "Delivery person not found." });
      return;
    }
    person.username = personInput.username;
    person.email = personInput.email;
    person.phonenumber = personInput.phone;
    await person.save();
    res.json({ success: true, person: { _id: person._id.toString(), username: person.username, email: person.email, phone: person.phonenumber } });
  } catch {
    res.status(500).json({ success: false, message: "Unable to update this delivery person." });
  }
}

export async function deleteDeliveryPerson(req: express.Request, res: express.Response): Promise<void> {
  const email = ownerEmail(req, res);
  if (!email) return;
  const personParam = req.params.personId;
  const personId = Array.isArray(personParam) ? personParam[0] : personParam;
  if (!mongoose.isValidObjectId(personId)) {
    res.status(400).json({ success: false, message: "Delivery person ID is invalid." });
    return;
  }
  try {
    const restaurant = await restaurants.findOne({ email }).select("_id name").lean();
    if (!restaurant || !await delivary.findOneAndDelete({ _id: personId, restaurantId: restaurant._id })) {
      res.status(404).json({ success: false, message: "Delivery person not found." });
      return;
    }
    const assignedOrderFilter = {
      restaurant: restaurant.name,
      deliveryPersonId: new mongoose.Types.ObjectId(personId),
    };
    await orders.updateMany(
      { ...assignedOrderFilter, status: { $in: ["Preparing", "On the way"] } },
      { $set: { status: "Preparing" }, $unset: { deliveryPersonId: "" } },
    );
    // Completed and cancelled orders keep their terminal status, but no longer
    // retain a reference to the deleted delivery person.
    await orders.updateMany(assignedOrderFilter, { $unset: { deliveryPersonId: "" } });
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, message: "Unable to remove this delivery person." });
  }
}

export async function assignDeliveryPerson(req: express.Request, res: express.Response): Promise<void> {
  const email = ownerEmail(req, res);
  if (!email) return;
  const orderParam = req.params.id;
  const orderId = Array.isArray(orderParam) ? orderParam[0] : orderParam;
  const rawPersonId = req.body?.deliveryPersonId;
  if (!mongoose.isValidObjectId(orderId) || (rawPersonId !== null && (typeof rawPersonId !== "string" || !mongoose.isValidObjectId(rawPersonId)))) {
    res.status(400).json({ success: false, message: "Order or delivery person ID is invalid." });
    return;
  }
  try {
    const restaurant = await restaurants.findOne({ email }).select("_id name").lean();
    if (!restaurant) {
      res.status(404).json({ success: false, message: "Your restaurant listing could not be found." });
      return;
    }
    if (rawPersonId !== null) {
      if (!await delivary.exists({ _id: rawPersonId, restaurantId: restaurant._id })) {
        res.status(404).json({ success: false, message: "Choose a delivery person from your restaurant." });
        return;
      }
      const assignedElsewhere = await orders.exists({
        restaurant: restaurant.name,
        _id: { $ne: orderId },
        deliveryPersonId: new mongoose.Types.ObjectId(rawPersonId),
        status: { $in: ["Preparing", "On the way"] },
      });
      if (assignedElsewhere) {
        res.status(409).json({ success: false, message: "This delivery person is already busy with an active order." });
        return;
      }
    }
    const update = rawPersonId === null
      ? { $unset: { deliveryPersonId: "" } }
      : { $set: { deliveryPersonId: new mongoose.Types.ObjectId(rawPersonId) } };
    const order = await orders.findOneAndUpdate(
      { _id: orderId, restaurant: restaurant.name },
      update,
      { new: true },
    ).select("_id deliveryPersonId").lean();
    if (!order) {
      res.status(404).json({ success: false, message: "Order not found for your restaurant." });
      return;
    }
    res.json({ success: true, order: { _id: order._id.toString(), deliveryPersonId: order.deliveryPersonId?.toString() ?? null } });
  } catch {
    res.status(500).json({ success: false, message: "Unable to assign this delivery person." });
  }
}
