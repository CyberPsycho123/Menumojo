import express from "express";
import jwt from "jsonwebtoken";
import { users } from "../models/userauth.ts";

async function getProfileAuth(
  req: express.Request,
  res: express.Response,
): Promise<void> {
  try {
    const token = req.cookies.authToken;
    if (!token) {
      res.status(401).json({ success: false, message: "Please sign in to view your profile." });
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
    if (typeof decoded === "string" || typeof decoded.email !== "string") {
      res.status(401).json({ success: false, message: "Invalid authentication token." });
      return;
    }

    const user = await users.findOne({ email: decoded.email }).select(
      "username email phonenumber address pincode state district",
    );
    if (!user) {
      res.status(404).json({ success: false, message: "User profile not found." });
      return;
    }

    res.json({
      success: true,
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
    const status = error instanceof jwt.JsonWebTokenError ? 401 : 500;
    res.status(status).json({
      success: false,
      message: status === 401 ? "Invalid or expired authentication token." : "Unable to load your profile.",
    });
  }
}

export default getProfileAuth;
