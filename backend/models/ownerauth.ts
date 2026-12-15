import mongoose, { Schema, type Model } from "mongoose";



export interface UserProfile {
  username: string;
  email: string;
  passwordHash: string;
  restaurant_name:string;
  phonenumber: string;
  address: string;
  pincode: string;
  state: string;
  district: string;
}



const ownerProfileSchema = new Schema<UserProfile>(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    restaurant_name: {
      type: String,
      required: true,
      unique: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: { type: String, required: true, select: false },
    phonenumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: /^[6-9]\d{9}$/,
      minlength: 10,
      maxlength: 10
    },
    address: { type: String, required: true, trim: true },
    pincode: {
      type: String,
      required: true,
      match: /^[1-9][0-9]{5}$/,
    },
    state: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);


export const owners: Model<UserProfile> =
  (mongoose.models.Owner as Model<UserProfile> | undefined) ?? mongoose.model<UserProfile>("Owner", ownerProfileSchema);
