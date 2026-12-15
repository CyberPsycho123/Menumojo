import express from "express";
import { owners } from "../models/ownerauth.ts";

export default async function checkOwnerEmail(req: express.Request, res: express.Response): Promise<void> {
  const email = req.body?.email;
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    res.status(400).json({ success: false, message: "Enter a valid email address." });
    return;
  }

  try {
    const existingOwner = await owners.exists({ email: email.trim().toLowerCase() });
    if (existingOwner) {
      res.status(409).json({
        success: false,
        exists: true,
        message: "An owner account with this email already exists. Please sign in.",
      });
      return;
    }

    res.json({ success: true, exists: false });
  } catch {
    res.status(500).json({ success: false, message: "Unable to check this email right now." });
  }
}
