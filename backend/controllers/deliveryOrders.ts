import express from "express";
import { delivary } from "../models/delivary.ts";
import { orders } from "../models/orders.ts";

export default async function getAssignedDeliveryOrders(req: express.Request, res: express.Response): Promise<void> {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 60) {
    res.status(400).json({ success: false, message: "Enter a valid delivery account email." });
    return;
  }

  try {
    const appwriteJwt = req.header("X-Appwrite-JWT");
    const appwriteEndpoint = process.env.APPWRITE_ENDPOINT?.trim().replace(/\/+$/, "");
    const appwriteProjectId = process.env.APPWRITE_PROJECT_ID?.trim();
    if (!appwriteJwt) {
      res.status(401).json({ success: false, message: "Verify your email before loading delivery assignments." });
      return;
    }
    if (!appwriteEndpoint || !appwriteProjectId) {
      res.status(503).json({ success: false, message: "Delivery verification is not configured." });
      return;
    }

    const accountEndpoint = appwriteEndpoint.endsWith("/v1")
      ? `${appwriteEndpoint}/account`
      : `${appwriteEndpoint}/v1/account`;
    const appwriteResponse = await fetch(accountEndpoint, {
      headers: {
        "X-Appwrite-Project": appwriteProjectId,
        "X-Appwrite-JWT": appwriteJwt,
      },
      cache: "no-store",
    });
    if (!appwriteResponse.ok) {
      res.status(401).json({ success: false, message: "Your email verification has expired. Please sign in again." });
      return;
    }
    const appwriteAccount = await appwriteResponse.json() as { email?: string; emailVerification?: boolean };
    if (appwriteAccount.email?.trim().toLowerCase() !== email || !appwriteAccount.emailVerification) {
      res.status(403).json({ success: false, message: "Verify the email associated with this delivery account." });
      return;
    }

    const matchingPeople = await delivary.find({ email }).select("_id username email").limit(2).lean();
    if (matchingPeople.length === 0) {
      res.status(401).json({ success: false, message: "No delivery account was found for that email." });
      return;
    }
    if (matchingPeople.length > 1) {
      res.status(409).json({ success: false, message: "This email is linked to multiple delivery profiles. Contact your restaurant manager." });
      return;
    }
    const person = matchingPeople[0];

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
  } catch {
    res.status(500).json({ success: false, message: "Unable to load your assigned orders." });
  }
}
