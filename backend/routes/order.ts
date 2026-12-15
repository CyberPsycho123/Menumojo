import express from "express";
import getorder from "../controllers/getorder.ts"
import sendorder from "../controllers/sendorder.ts"
import getOrderById from "../controllers/getOrderById.ts";
import cancelOrder from "../controllers/cancelOrder.ts";
const router = express.Router();

router.patch("/order/:id/cancel", cancelOrder);
router.get("/order/:id", getOrderById);
router.route("/order").get(getorder).post(sendorder);
export default router;
