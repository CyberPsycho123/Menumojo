import express from "express";
import { createReview, getReviews } from "../controllers/reviews.ts";

const router = express.Router();

router.route("/review/:id").get(getReviews).post(createReview);

export default router;
