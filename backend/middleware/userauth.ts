import express from "express";
import sendUserAuth from "../controllers/senduserauth.ts";
import createUserAuth from "../controllers/createuserauth.ts";
import getUserAuth from "../controllers/getuserauth.ts";
import getProfileAuth from "../controllers/getprofileauth.ts";
import patchUserAuth from "../controllers/patchuserauth.ts";
import logoutUserAuth from "../controllers/logoutuserauth.ts";
import checkUserAvailability from "../controllers/checkuseravailability.ts";
const router = express.Router();

router.route("/authenticated").get(getUserAuth).post(sendUserAuth);
router.post("/check-availability", checkUserAvailability);
router.post("/create", createUserAuth);
router.route("/profile").get(getProfileAuth).patch(patchUserAuth);
router.route("/deauthenticate").post(logoutUserAuth);
export default router;
