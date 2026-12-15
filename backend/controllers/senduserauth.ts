import express from "express";
import jwt from "jsonwebtoken";
import argon2 from "argon2";
import { users } from "../models/userauth.ts";

async function sendUserAuth(
  req: express.Request,
  res: express.Response,
): Promise<void> {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || typeof password !== "string") {
      res.status(400).json({ success: false, message: "Email and password are required." });
      return;
    }

    const user = await users.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
    if (!user?.passwordHash || !(await argon2.verify(user.passwordHash, password))) {
      res.status(401).json({ success: false, message: "Invalid email or password." });
      return;
    }

    const token = jwt.sign(
      { email: user.email },
      process.env.JWT_SECRET as string,
      { expiresIn: "1h" },
    );
    res.cookie("authToken", token, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
    });
    res.status(200).json({ success: true, message: "Signed in successfully." });
  } catch {
    res.status(500).json({ success: false, message: "Unable to sign in. Please try again." });
  }
}

export default sendUserAuth;
