import express from "express";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { owners } from "../models/ownerauth.ts";

export default async function sendOwnerAuth(req: express.Request, res: express.Response): Promise<void> {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string") {
    res.status(400).json({ success: false, message: "Enter your email and password." });
    return;
  }

  try {
    const owner = await owners.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
    if (!owner?.passwordHash || !(await argon2.verify(owner.passwordHash, password))) {
      res.status(401).json({ success: false, message: "Email or password is incorrect." });
      return;
    }

    const token = jwt.sign({ email: owner.email, role: "owner" }, process.env.JWT_SECRET as string, { expiresIn: "1h" });
    res.cookie("ownerToken", token, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      maxAge: 60 * 60 * 1000,
    });
    res.json({ success: true, message: "Welcome back to your restaurant dashboard." });
  } catch {
    res.status(500).json({ success: false, message: "Unable to sign in right now." });
  }
}
