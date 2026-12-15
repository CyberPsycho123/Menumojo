import express from "express";
import completeDeliverypersonAuth from "../controllers/completeDeliverypersonAuth.ts";
import getDeliverypersonSession from "../controllers/getDeliverypersonSession.ts";
import logoutDeliverypersonAuth from "../controllers/logoutDeliverypersonAuth.ts";
import placeDeliveryOrder from "../controllers/placeDeliveryOrder.ts";
import sendDeliverypersonAuth from "../controllers/sendDeliverypersonAuth.ts";

const router = express.Router();

router.post("/login", sendDeliverypersonAuth);
router.post("/complete", completeDeliverypersonAuth);
router.get("/session", getDeliverypersonSession);
router.post("/orders/:orderId/place", placeDeliveryOrder);
router.post("/logout", logoutDeliverypersonAuth);

export default router;
