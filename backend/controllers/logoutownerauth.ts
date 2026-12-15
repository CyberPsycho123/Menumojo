import express from "express";

export default function logoutOwnerAuth(_req: express.Request, res: express.Response): void {
  res.clearCookie("ownerToken", {
    httpOnly: true,
    secure: true,
    sameSite: "none",
  });
  res.json({ success: true, message: "Signed out successfully." });
}
