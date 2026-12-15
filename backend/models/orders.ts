import mongoose, { Schema } from "mongoose";

export type OrderStatus = "Preparing" | "On the way" | "Delivered" | "Cancelled";

export interface OrderItem {
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  productId?: mongoose.Types.ObjectId;
  deliveryPersonId?: mongoose.Types.ObjectId;
  email: string;
  username: string;
  phonenumber: string;
  restaurant: string;
  image: string;
  placedAt: Date;
  status: OrderStatus;
  revenueCredited?: boolean;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  tax: number;
  total: number;
  paymentMethod: string;
  deliveryAddress: string;
}

const orderItemSchema = new Schema<OrderItem>(
  {
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const orderSchema = new Schema<Order>(
  {
    email: { type: String, required: true, trim: true, lowercase: true, index: true },
    username: { type: String, required: true, trim: true },
    phonenumber: { type: String, required: true, trim: true, match: /^[6-9]\d{9}$/ },
    productId: { type: Schema.Types.ObjectId },
    deliveryPersonId: { type: Schema.Types.ObjectId, default: undefined },
    restaurant: { type: String, required: true, trim: true },
    image: { type: String, required: true, trim: true },
    placedAt: { type: Date, required: true },
    status: {
      type: String,
      enum: ["Preparing", "On the way", "Delivered", "Cancelled"],
      required: true,
    },
    revenueCredited: { type: Boolean, default: false },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, required: true, min: 0 },
    platformFee: { type: Number, required: true, min: 0 },
    tax: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, required: true, trim: true },
    deliveryAddress: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);

export const orders: mongoose.Model<Order> =
  (mongoose.models.orders as mongoose.Model<Order> | undefined) ??
  mongoose.model<Order>("orders", orderSchema);
