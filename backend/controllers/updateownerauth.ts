import express from "express";
import jwt from "jsonwebtoken";
import { owners } from "../models/ownerauth.ts";

const ownerTokenCookie = {
  httpOnly: true,
  secure: true,
  sameSite: "none" as const,
  maxAge: 60 * 60 * 1000,
};

export default async function updateOwnerAuth(req: express.Request, res: express.Response): Promise<void> {
  const token = req.cookies.ownerToken;
  if (!token) {
    res.status(401).json({ success: false, message: "Please sign in to update your owner profile." });
    return;
  }

  let decoded: string | jwt.JwtPayload;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET as string);
  } catch {
    res.status(401).json({ success: false, message: "Your owner session is invalid or expired. Please sign in again." });
    return;
  }
  if (typeof decoded === "string" || typeof decoded.email !== "string" || decoded.role !== "owner") {
    res.status(401).json({ success: false, message: "Your owner session is invalid. Please sign in again." });
    return;
  }

  const { username, email, restaurant_name, phonenumber, address, pincode, state, district } = req.body ?? {};
  if ([username, email, restaurant_name, phonenumber, address, pincode, state, district].some((value) => typeof value !== "string" || !value.trim())) {
    res.status(400).json({ success: false, message: "Complete all owner profile fields." });
    return;
  }

  const normalizedUsername = (username as string).trim().toLowerCase();
  const normalizedEmail = (email as string).trim().toLowerCase();
  const normalizedRestaurantName = (restaurant_name as string).trim();
  const normalizedPhone = (phonenumber as string).trim();
  const normalizedAddress = (address as string).trim();
  const normalizedPincode = (pincode as string).trim();
  const normalizedState = (state as string).trim();
  const normalizedDistrict = (district as string).trim();

  if (!/^[a-z0-9]+(?:[._][a-z0-9]+)*$/.test(normalizedUsername) || normalizedUsername.length < 3 || normalizedUsername.length > 30) {
    res.status(400).json({ success: false, message: "Username must be 3–30 letters or numbers, with dots or underscores between words." });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    res.status(400).json({ success: false, message: "Enter a valid email address." });
    return;
  }
  if (normalizedRestaurantName.length > 120 || normalizedAddress.length > 180) {
    res.status(400).json({ success: false, message: "Restaurant name must be at most 120 characters and address at most 180 characters." });
    return;
  }
  if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
    res.status(400).json({ success: false, message: "Enter a valid 10-digit Indian mobile number." });
    return;
  }
  if (!/^[1-9]\d{5}$/.test(normalizedPincode)) {
    res.status(400).json({ success: false, message: "Enter a valid 6-digit PIN code." });
    return;
  }

  try {
    const owner = await owners.findOneAndUpdate(
      { email: decoded.email },
      { $set: {
        username: normalizedUsername,
        email: normalizedEmail,
        restaurant_name: normalizedRestaurantName,
        phonenumber: normalizedPhone,
        address: normalizedAddress,
        pincode: normalizedPincode,
        state: normalizedState,
        district: normalizedDistrict,
      } },
      { new: true, runValidators: true },
    ).select("username email restaurant_name phonenumber address pincode state district").lean();

    if (!owner) {
      res.status(404).json({ success: false, message: "Owner profile not found." });
      return;
    }

    const refreshedToken = jwt.sign({ email: owner.email, role: "owner" }, process.env.JWT_SECRET as string, { expiresIn: "1h" });
    res.cookie("ownerToken", refreshedToken, ownerTokenCookie);
    res.json({
      success: true,
      message: "Owner profile updated successfully.",
      owner: {
        username: owner.username,
        email: owner.email,
        restaurant_name: owner.restaurant_name,
        phonenumber: owner.phonenumber,
        address: owner.address,
        pincode: owner.pincode,
        state: owner.state,
        district: owner.district,
      },
    });
  } catch (error: unknown) {
    const mongoError = error as { code?: number; keyPattern?: Record<string, unknown> };
    if (mongoError.code === 11000) {
      const duplicateField = Object.keys(mongoError.keyPattern ?? {})[0];
      const fieldName = duplicateField === "phonenumber" ? "phone number" : duplicateField === "restaurant_name" ? "restaurant name" : duplicateField ?? "profile field";
      res.status(409).json({ success: false, message: `That ${fieldName} is already in use.` });
      return;
    }
    res.status(400).json({ success: false, message: "Please check your owner profile details and try again." });
  }
}
