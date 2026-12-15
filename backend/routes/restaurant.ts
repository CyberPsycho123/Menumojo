import express from "express";
import createRestaurant from "../controllers/createRestaurant.ts";
import deleteRestaurant from "../controllers/deleteRestaurant.ts";
import getRestaurant from "../controllers/getRestaurant.ts";
import listRestaurants from "../controllers/listRestaurants.ts";
import { createRestaurantMenuItem, deleteRestaurantMenuItem, getRestaurantMenuItems, updateRestaurantMenuItem } from "../controllers/restaurantMenuItems.ts";
import updateRestaurant from "../controllers/updateRestaurant.ts";
import getRestaurantOrders from "../controllers/getRestaurantOrders.ts";
import approveRestaurantOrder from "../controllers/approveRestaurantOrder.ts";
import { assignDeliveryPerson, createDeliveryPerson, deleteDeliveryPerson, getDeliveryDashboard, updateDeliveryPerson } from "../controllers/delivery.ts";
import { restaurantImageUpload } from "../middleware/restaurantUpload.ts";

const router = express.Router();

router.get("/restaurants", listRestaurants);
router.get("/restaurant/orders", getRestaurantOrders);
router.patch("/restaurant/orders/:id/approve", approveRestaurantOrder);
router.get("/restaurant/delivery", getDeliveryDashboard);
router.post("/restaurant/delivery/people", createDeliveryPerson);
router.patch("/restaurant/delivery/people/:personId", updateDeliveryPerson);
router.delete("/restaurant/delivery/people/:personId", deleteDeliveryPerson);
router.patch("/restaurant/orders/:id/delivery-person", assignDeliveryPerson);
router.route("/restaurant/items")
  .get(getRestaurantMenuItems)
  .post(restaurantImageUpload.array("images", 10), createRestaurantMenuItem);
router.route("/restaurant/items/:id")
  .patch(restaurantImageUpload.array("images", 10), updateRestaurantMenuItem)
  .delete(deleteRestaurantMenuItem);

router.route("/restaurant")
  .get(getRestaurant)
  .post(restaurantImageUpload.array("images", 10), createRestaurant)
  .patch(restaurantImageUpload.array("images", 10), updateRestaurant)
  .delete(deleteRestaurant);

router.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof Error) {
    res.status("code" in error && error.code === "LIMIT_FILE_SIZE" ? 413 : 400)
      .json({ success: false, message: error.message });
    return;
  }
  res.status(400).json({ success: false, message: "Unable to process image uploads." });
});

export default router;
