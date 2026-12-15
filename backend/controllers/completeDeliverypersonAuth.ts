import express from "express";
import jwt from "jsonwebtoken";
import { delivary } from "../models/delivary.ts";

const authenticatedCookie = {
  httpOnly: true,
  secure: true,
  sameSite: "none" as const,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export default async function completeDeliverypersonAuth(req: express.Request, res: express.Response): Promise<void> {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    res.status(503).json({ success: false, message: "Delivery sign-in is not configured." });
    return;
  }

  try {
    const pendingToken = req.cookies?.deliveryPersonToken;
    if (!pendingToken) {
      res.status(401).json({ success: false, message: "Your sign-in expired. Please request a new code." });
      return;
    }

    const pending = jwt.verify(pendingToken, jwtSecret);
    if (typeof pending === "string" || pending.role !== "deliveryperson_pending" || typeof pending.email !== "string") {
      res.status(401).json({ success: false, message: "Your sign-in expired. Please request a new code." });
      return;
    }

    const appwriteJwt = req.header("X-Appwrite-JWT");
    const endpoint = process.env.APPWRITE_ENDPOINT?.trim().replace(/\/+$/, "");
    const projectId = process.env.APPWRITE_PROJECT_ID?.trim();
    if (!appwriteJwt || !endpoint || !projectId) {
      res.status(appwriteJwt ? 503 : 401).json({ success: false, message: appwriteJwt ? "Email verification is not configured." : "Verify your email before continuing." });
      return;
    }

    const accountEndpoint = endpoint.endsWith("/v1") ? `${endpoint}/account` : `${endpoint}/v1/account`;
    const accountResponse = await fetch(accountEndpoint, {
      headers: { "X-Appwrite-Project": projectId, "X-Appwrite-JWT": appwriteJwt },
      cache: "no-store",
    });
    if (!accountResponse.ok) {
      res.status(401).json({ success: false, message: "Your email verification expired. Please sign in again." });
      return;
    }

    const appwriteAccount = await accountResponse.json() as { email?: string; emailVerification?: boolean };
    const email = pending.email.trim().toLowerCase();
    if (appwriteAccount.email?.trim().toLowerCase() !== email || !appwriteAccount.emailVerification) {
      res.status(403).json({ success: false, message: "Verify the email associated with this delivery account." });
      return;
    }

    const people = await delivary.find({ email }).select("_id username email").limit(2).lean();
    if (people.length === 0) {
      res.status(404).json({ success: false, message: "No delivery account was found for that email." });
      return;
    }
    if (people.length > 1) {
      res.status(409).json({ success: false, message: "This email is linked to multiple delivery profiles. Contact your restaurant manager." });
      return;
    }

    const person = people[0];
    const sessionToken = jwt.sign({ sub: person._id.toString(), email, role: "deliveryperson" }, jwtSecret, { expiresIn: "7d" });
    res.cookie("deliveryPersonToken", sessionToken, authenticatedCookie);
    res.status(200).json({ success: true, message: "Email verified. Your delivery session is ready." });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ success: false, message: "Your sign-in expired. Please request a new code." });
      return;
    }
    res.status(500).json({ success: false, message: "Unable to complete delivery sign-in." });
  }
}
