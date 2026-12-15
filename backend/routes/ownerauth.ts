import express from "express";
import createOwnerAuth from "../controllers/createownerauth.ts";
import getOwnerAuth from "../controllers/getownerauth.ts";
import logoutOwnerAuth from "../controllers/logoutownerauth.ts";
import sendOwnerAuth from "../controllers/sendownerauth.ts";
import updateOwnerAuth from "../controllers/updateownerauth.ts";
import checkOwnerEmail from "../controllers/checkownerauth.ts";

const router = express.Router();

router.post("/check-email", checkOwnerEmail);
router.post("/signup", createOwnerAuth);
router.post("/login", sendOwnerAuth);
router.get("/authenticated", getOwnerAuth);
router.patch("/profile", updateOwnerAuth);
router.post("/logout", logoutOwnerAuth);

export default router;
