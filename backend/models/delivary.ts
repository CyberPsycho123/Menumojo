import mongoose, { Schema, type Model } from "mongoose";

export interface DelivaryPerson {
  _id: mongoose.Types.ObjectId;
  restaurantId: mongoose.Types.ObjectId;
  username: string;
  email: string;
  phonenumber: string;
}

const delivarySchema = new Schema<DelivaryPerson>({
  restaurantId: { type: Schema.Types.ObjectId, ref: "restaurants", required: true, index: true },
  username: { type: String, required: true, trim: true, minlength: 3, maxlength: 30 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 60 },
  phonenumber: { type: String, required: true, trim: true, match: /^[6-9]\d{9}$/ },
});

export const delivary: Model<DelivaryPerson> =
  (mongoose.models.delivary as Model<DelivaryPerson> | undefined) ??
  mongoose.model<DelivaryPerson>("delivary", delivarySchema);
