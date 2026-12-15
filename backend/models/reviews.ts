import mongoose, { Schema, type Model } from "mongoose";



export interface Reviews {
  productId: mongoose.Types.ObjectId;
  username: string;
  email: string;
  rating: number;
  comment: string;
  createdAt?: Date;
  updatedAt?: Date;
}



const ReviewSchema = new Schema<Reviews>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    rating: {
        type: Number,
        required: true,
        max: 5,
        min: 1,
    },
    comment: {
        type: String,
        required: true,
        trim: true,
        maxlength: 500,
    }

  },
  { timestamps: true },
);

ReviewSchema.index({ productId: 1, createdAt: -1 });


export const review: Model<Reviews> =
  (mongoose.models.Review as Model<Reviews> | undefined) ??
  mongoose.model<Reviews>("Review", ReviewSchema);
