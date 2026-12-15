import express from "express";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { owners } from "../models/ownerauth.ts";

const ownerTokenCookie = {
  httpOnly: true,
  secure: true,
  sameSite: "none" as const,
  maxAge: 60 * 60 * 1000,
};

export default async function createOwnerAuth(req: express.Request, res: express.Response): Promise<void> {
  const { username, email, password, confirmPassword, restaurant_name, phonenumber, address, pincode, state, district } = req.body ?? {};
  if ([username, email, password, confirmPassword, restaurant_name, phonenumber, address, pincode, state, district].some((value) => typeof value !== "string" || !value.trim())) {
    res.status(400).json({ success: false, message: "Complete all fields to create your owner account." });
    return;
  }

  const normalizedEmail = (email as string).trim().toLowerCase();
  const normalizedUsername = (username as string).trim().toLowerCase();
  const restaurantName = (restaurant_name as string).trim();
  const phone = (phonenumber as string).trim();
  const postalCode = (pincode as string).trim();
  const ownerAddress = (address as string).trim();
  const ownerState = (state as string).trim();
  const ownerDistrict = (district as string).trim();

  if (!/^[a-z0-9]+(?:[._][a-z0-9]+)*$/.test(normalizedUsername) || normalizedUsername.length < 3 || normalizedUsername.length > 30) {
    res.status(400).json({ success: false, message: "Username must be 3–30 letters or numbers, with dots or underscores between words." });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    res.status(400).json({ success: false, message: "Enter a valid email address." });
    return;
  }
  if ((password as string).length < 8 || (password as string).length > 128) {
    res.status(400).json({ success: false, message: "Password must be between 8 and 128 characters." });
    return;
  }
  if (password !== confirmPassword) {
    res.status(400).json({ success: false, message: "Passwords do not match." });
    return;
  }
  if (!/^[6-9]\d{9}$/.test(phone)) {
    res.status(400).json({ success: false, message: "Enter a valid 10-digit Indian mobile number." });
    return;
  }
  if (!/^[1-9]\d{5}$/.test(postalCode)) {
    res.status(400).json({ success: false, message: "Enter a valid 6-digit PIN code." });
    return;
  }

  try {
    const passwordHash = await argon2.hash(password as string, { type: argon2.argon2id });
    const owner = await owners.create({
      username: normalizedUsername,
      email: normalizedEmail,
      passwordHash,
      restaurant_name: restaurantName,
      phonenumber: phone,
      address: ownerAddress,
      pincode: postalCode,
      state: ownerState,
      district: ownerDistrict,
    });
    const token = jwt.sign({ email: owner.email, role: "owner" }, process.env.JWT_SECRET as string, { expiresIn: "1h" });
    res.cookie("ownerToken", token, ownerTokenCookie);
    res.status(201).json({ success: true, message: "Your restaurant owner account is ready." });
  } catch (error: unknown) {
    const mongoError = error as { code?: number; keyPattern?: Record<string, unknown> };
    if (mongoError.code === 11000) {
      const duplicateField = Object.keys(mongoError.keyPattern ?? {})[0];
      const fieldLabel = duplicateField === "restaurant_name" ? "restaurant name" : duplicateField === "phonenumber" ? "phone number" : duplicateField ?? "account details";
      res.status(409).json({ success: false, message: `That ${fieldLabel} is already registered.` });
      return;
    }
    res.status(500).json({ success: false, message: "Unable to create your account right now." });
  }
}
