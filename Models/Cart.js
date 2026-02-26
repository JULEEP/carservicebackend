import mongoose from "mongoose";

const cartSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    packages: [
      {
        packageId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Package",
        },
         carId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "ServiceCar", // 👈 IMPORTANT
        },
        packageName: { type: String },
        serviceId: { type: mongoose.Schema.Types.ObjectId, ref: "ServiceName" },
        subServiceId: { type: mongoose.Schema.Types.ObjectId, ref: "SubService" },
        price: { type: Number },
        offerPrice: { type: Number },
        image: {
          public_id: String,
          url: String,
        },
        ratings: { type: Number, default: 0 },
        benefits: [{ type: String }],
      },
    ],
    subTotal: { type: Number, default: 0 }, // Sum of package prices
    total: { type: Number, default: 0 },    // Can include tax, discount etc.
  },
  { timestamps: true }
);

export default mongoose.model("Cart", cartSchema);
