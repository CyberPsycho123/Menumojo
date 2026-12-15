import express from "express";
import getAssignedDeliveryOrders from "../controllers/deliveryOrders.ts";
import checkDeliveryEmail from "../controllers/checkDeliveryEmail.ts";

const router = express.Router();

router.post("/delivery/check-email", checkDeliveryEmail);
router.post("/delivery/orders", getAssignedDeliveryOrders);

export default router;
