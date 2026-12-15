import express from "express";
import { users } from "../models/userauth.ts";

export default async function checkUserAvailability(req: express.Request, res: express.Response): Promise<void> {
  const { email, username, phonenumber } = req.body ?? {};
  if (typeof email !== "string" || typeof username !== "string" || typeof phonenumber !== "string") {
    res.status(400).json({ success: false, message: "Email, username, and phone number are required." });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedUsername = username.trim().toLowerCase();
  const normalizedPhone = phonenumber.trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    res.status(400).json({ success: false, message: "Enter a valid email address." });
    return;
  }
  if (!/^[a-z0-9]+(?:[._][a-z0-9]+)*$/.test(normalizedUsername) || normalizedUsername.length < 3 || normalizedUsername.length > 20) {
    res.status(400).json({ success: false, message: "Enter a valid username before continuing." });
    return;
  }
  if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
    res.status(400).json({ success: false, message: "Enter a valid 10-digit Indian mobile number." });
    return;
  }

  try {
    const [emailExists, usernameExists, phoneExists] = await Promise.all([
      users.exists({ email: normalizedEmail }),
      users.exists({ username: normalizedUsername }),
      users.exists({ phonenumber: normalizedPhone }),
    ]);

    if (emailExists) {
      res.status(409).json({ success: false, field: "email", message: "An account already exists with this email. Please sign in." });
      return;
    }
    if (usernameExists) {
      res.status(409).json({ success: false, field: "username", message: "That username is already taken. Choose another one." });
      return;
    }
    if (phoneExists) {
      res.status(409).json({ success: false, field: "phonenumber", message: "An account already exists with this phone number." });
      return;
    }

    res.json({ success: true, available: true });
  } catch {
    res.status(500).json({ success: false, message: "Unable to check your account details right now. Please try again." });
  }
}
