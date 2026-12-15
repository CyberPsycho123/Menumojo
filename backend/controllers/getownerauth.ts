import express from "express";
import jwt from "jsonwebtoken";
import { owners } from "../models/ownerauth.ts";

export default async function getOwnerAuth(req: express.Request, res: express.Response): Promise<void> {
  const token = req.cookies.ownerToken;
  if (!token) {
    res.status(401).json({ success: false, authenticated: false, message: "Please sign in to your restaurant owner account." });
    return;
  }

  let decoded: string | jwt.JwtPayload;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET as string);
  } catch (error: unknown) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.clearCookie("ownerToken", {
        httpOnly: true,
        secure: true,
        sameSite: "none",
      });
      res.status(401).json({ success: false, authenticated: false, message: "Your session expired or is no longer valid. Please sign in again." });
      return;
    }
    res.status(500).json({ success: false, authenticated: false, message: "Unable to verify your account." });
    return;
  }

  if (typeof decoded === "string" || typeof decoded.email !== "string" || decoded.role !== "owner") {
    res.clearCookie("ownerToken", {
      httpOnly: true,
      secure: true,
      sameSite: "none",
    });
    res.status(401).json({ success: false, authenticated: false, message: "Your owner session is invalid. Please sign in again." });
    return;
  }

  try {
    const owner = await owners.findOne({ email: decoded.email }).select("username email restaurant_name phonenumber address pincode state district").lean();
    if (!owner) {
      res.clearCookie("ownerToken", {
        httpOnly: true,
        secure: true,
        sameSite: "none",
      });
      res.status(401).json({ success: false, authenticated: false, message: "Your owner account could not be found. Please sign in again." });
      return;
    }
    res.json({
      success: true,
      authenticated: true,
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
  } catch {
    res.status(500).json({ success: false, authenticated: false, message: "Unable to verify your account." });
  }
}
