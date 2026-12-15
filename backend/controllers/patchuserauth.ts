import express from "express";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { users } from "../models/userauth.ts";

const editableFields = [
  "username",
  "email",
  "phonenumber",
  "address",
  "pincode",
  "state",
  "district",
] as const;

async function patchUserAuth(
  req: express.Request,
  res: express.Response,
): Promise<void> {
  try {
    const token = req.cookies.authToken;
    if (!token) {
      res.status(401).json({ success: false, message: "Please sign in to update your profile." });
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
    if (typeof decoded === "string" || typeof decoded.email !== "string") {
      res.status(401).json({ success: false, message: "Invalid authentication token." });
      return;
    }

    const updates: Record<string, string> = {};
    for (const field of editableFields) {
      if (req.body[field] !== undefined) {
        if (typeof req.body[field] !== "string") {
          res.status(400).json({ success: false, message: `Invalid ${field}.` });
          return;
        }
        updates[field] = req.body[field].trim();
      }
    }
    if (updates.email) updates.email = updates.email.toLowerCase();
    if (updates.username) updates.username = updates.username.toLowerCase();

    if (updates.username && (updates.username.length < 3 || updates.username.length > 20 || !/^[a-z0-9]+(?:[._][a-z0-9]+)*$/.test(updates.username))) {
      res.status(400).json({ success: false, message: "Username must be 3–20 letters or numbers, with dots or underscores between words." });
      return;
    }
    if (updates.email && (updates.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email))) {
      res.status(400).json({ success: false, message: "Enter a valid email address." });
      return;
    }
    if (updates.phonenumber && !/^[6-9]\d{9}$/.test(updates.phonenumber)) {
      res.status(400).json({ success: false, message: "Enter a valid 10-digit Indian mobile number." });
      return;
    }
    if (updates.pincode && !/^[1-9]\d{5}$/.test(updates.pincode)) {
      res.status(400).json({ success: false, message: "Enter a valid 6-digit PIN code." });
      return;
    }
    if (updates.address && (updates.address.length < 8 || updates.address.length > 120 || !/[\p{L}\p{N}]/u.test(updates.address) || /[^\p{L}\p{M}\p{N}\s,./#'-]/u.test(updates.address))) {
      res.status(400).json({ success: false, message: "Enter a valid delivery address of 8–120 characters." });
      return;
    }
    for (const field of ["state", "district"] as const) {
      if (updates[field] !== undefined && (updates[field].length === 0 || updates[field].length > 80)) {
        res.status(400).json({ success: false, message: `Enter a valid ${field}.` });
        return;
      }
    }

    const { currentPassword, newPassword, confirmNewPassword } = req.body;
    if (newPassword !== undefined || confirmNewPassword !== undefined || currentPassword !== undefined) {
      if (typeof currentPassword !== "string" || typeof newPassword !== "string" || typeof confirmNewPassword !== "string") {
        res.status(400).json({ success: false, message: "Enter your current password and both new password fields." });
        return;
      }
      if (newPassword.length < 8 || newPassword.length > 128) {
        res.status(400).json({ success: false, message: "New password must be between 8 and 128 characters." });
        return;
      }
      if (newPassword !== confirmNewPassword) {
        res.status(400).json({ success: false, message: "New passwords do not match." });
        return;
      }
      const userWithPassword = await users.findOne({ email: decoded.email }).select("+passwordHash");
      if (!userWithPassword?.passwordHash || !(await argon2.verify(userWithPassword.passwordHash, currentPassword))) {
        res.status(400).json({ success: false, message: "Current password is incorrect." });
        return;
      }
      updates.passwordHash = await argon2.hash(newPassword, { type: argon2.argon2id });
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ success: false, message: "No profile changes were provided." });
      return;
    }

    const user = await users.findOneAndUpdate(
      { email: decoded.email },
      { $set: updates },
      { new: true, runValidators: true },
    ).select("username email phonenumber address pincode state district");

    if (!user) {
      res.status(404).json({ success: false, message: "User profile not found." });
      return;
    }

    if (updates.email && updates.email !== decoded.email) {
      const refreshedToken = jwt.sign({ email: user.email }, process.env.JWT_SECRET as string, { expiresIn: "1h" });
      res.cookie("authToken", refreshedToken, {
        httpOnly: true,
        secure: true,
        sameSite: "none",
      });
    }

    res.json({
      success: true,
      message: "Profile updated successfully.",
      user: {
        username: user.username,
        email: user.email,
        phonenumber: user.phonenumber,
        address: user.address,
        pincode: user.pincode,
        state: user.state,
        district: user.district,
      },
    });
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      res.status(409).json({ success: false, message: "Those details are already used by another account." });
      return;
    }
    if (error instanceof Error && error.name === "ValidationError") {
      res.status(400).json({ success: false, message: "Please check your profile details and try again." });
      return;
    }
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ success: false, message: "Invalid or expired authentication token." });
      return;
    }
    res.status(500).json({ success: false, message: "Unable to update your profile right now." });
  }
}

export default patchUserAuth;
