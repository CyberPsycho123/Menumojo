import express from "express";
import { delivary } from "../models/delivary.ts";

export default async function checkDeliveryEmail(req: express.Request, res: express.Response): Promise<void> {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 60) {
    res.status(400).json({ success: false, message: "Enter a valid delivery account email." });
    return;
  }

  try {
    const matchingPeople = await delivary.find({ email }).select("_id").limit(2).lean();
    if (matchingPeople.length === 0) {
      res.status(401).json({ success: false, message: "No delivery account was found for that email." });
      return;
    }
    if (matchingPeople.length > 1) {
      res.status(409).json({ success: false, message: "This email is linked to multiple delivery profiles. Contact your restaurant manager." });
      return;
    }
    res.json({ success: true, available: true });
  } catch {
    res.status(500).json({ success: false, message: "Unable to check your delivery account right now." });
  }
}
