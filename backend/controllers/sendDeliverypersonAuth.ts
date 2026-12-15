import express from "express";
import jwt from "jsonwebtoken";
import { delivary } from "../models/delivary.ts";

const deliveryPersonCookie = {
  httpOnly: true,
  secure: true,
  sameSite: "none" as const,
  maxAge: 10 * 60 * 1000,
};

function clearDeliveryPersonCookie(res: express.Response): void {
  res.clearCookie("deliveryPersonToken", {
    httpOnly: true,
    secure: true,
    sameSite: "none",
  });
}

export default async function sendDeliverypersonAuth(req: express.Request, res: express.Response): Promise<void> {
  clearDeliveryPersonCookie(res);
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 60) {
    res.status(400).json({ success: false, message: "Enter a valid delivery account email." });
    return;
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    res.status(503).json({ success: false, message: "Delivery sign-in is not configured. Please try again later." });
    return;
  }

  try {
    const people = await delivary.find({ email }).select("_id email").limit(2).lean();
    if (people.length === 0) {
      res.status(404).json({ success: false, message: "No delivery account was found for that email." });
      return;
    }
    if (people.length > 1) {
      res.status(409).json({ success: false, message: "This email is linked to multiple delivery profiles. Contact your restaurant manager." });
      return;
    }

    const token = jwt.sign({ email, role: "deliveryperson_pending" }, jwtSecret, { expiresIn: "10m" });
    res.cookie("deliveryPersonToken", token, deliveryPersonCookie);
    res.status(200).json({ success: true, message: "Delivery account found. Continue with email verification." });
  } catch {
    res.status(500).json({ success: false, message: "Unable to check your delivery account right now." });
  }
}
