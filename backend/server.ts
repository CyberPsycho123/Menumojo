import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import startServer from "./config/connection.ts";
import { configureCloudinary } from "./config/cloudinary.ts";
import useAuthRoutes from "./middleware/userauth.ts";
import order from './routes/order.ts';
import review from "./routes/review.ts";
import restaurant from "./routes/restaurant.ts";
import ownerAuth from "./routes/ownerauth.ts";
import delivery from "./routes/delivery.ts";
import cookieParser from "cookie-parser";
import path from "node:path";
import deliveryAuth from "./routes/deliveryauth.ts";
import { fileURLToPath } from "node:url";
import cluster from "node:cluster";
import health from "./routes/health.ts";
import { availableParallelism } from "node:os";


dotenv.config();
configureCloudinary();

const app = express();
const allowedOrigins = [process.env.FRONTEND_ORIGIN, process.env.RESTAURANT_ORIGIN, process.env.DELIVERY_ORIGIN]
  .filter((value): value is string => Boolean(value))
  .map((value) => value.trim());

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error("Origin is not allowed by CORS."));
  },
  credentials: true,
}));
app.use((req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    next();
    return;
  }

  const requestOrigin = req.get("origin");
  if (!requestOrigin || !allowedOrigins.includes(requestOrigin)) {
    res.status(403).json({ success: false, message: "Request origin is not allowed." });
    return;
  }

  next();
});
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(cookieParser());
app.use("/uploads", express.static(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "uploads"), {
  fallthrough: false,
  immutable: true,
  maxAge: "1y",
}));

app.use("/userauth",useAuthRoutes);
app.use("/ownerauth", ownerAuth);
app.use("/deliveryauth", deliveryAuth);
app.use("/", delivery);
app.use("/", health);
app.use("/",order);
app.use("/", review);
app.use("/", restaurant);

if (cluster.isPrimary) {
  const workerCount = Number(availableParallelism());

  if (!Number.isInteger(workerCount) || workerCount < 1) {
    throw new Error("CLUSTER_WORKERS must be a positive integer");
  }

  console.info(`Starting ${workerCount} backend worker(s)`);
  for (let index = 0; index < workerCount; index += 1) {
    cluster.fork();
  }

  let shuttingDown = false;
  cluster.on("exit", (worker, code, signal) => {
    console.error(`Backend worker ${worker.process.pid} exited (code ${code}, signal ${signal})`);
    if (!shuttingDown) {
      console.info("Starting a replacement backend worker");
      cluster.fork();
    }
  });

  const shutdown = (signal: NodeJS.Signals) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.info(`Received ${signal}; stopping backend workers`);
    for (const worker of Object.values(cluster.workers ?? {})) {
      worker?.process.kill(signal);
    }
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
} else {
  void startServer(app, process.env.MONGO_URI as string);
}
