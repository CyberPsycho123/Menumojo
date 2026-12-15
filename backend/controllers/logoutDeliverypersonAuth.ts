import express from "express";

export default function logoutDeliverypersonAuth(_req: express.Request, res: express.Response): void {
  res.clearCookie("deliveryPersonToken", {
    httpOnly: true,
    secure: true,
    sameSite: "none",
  });
  res.status(200).json({ success: true, message: "Signed out successfully." });
}
