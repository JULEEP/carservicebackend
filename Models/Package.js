import mongoose from "mongoose";

const packageSchema = new mongoose.Schema(
  {
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceName",
    },
    subServiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubService",
    },
     carId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceCar",
    },
    packageName: {
      type: String,
    },
    price: {
      type: Number,
    },
    offerPrice: {
      type: Number,
    },
    image: {
      public_id: String,
      url: String,
    },
    ratings: {
      type: Number,
      default: 0,
    },
    benefits: [
      {
        type: String,
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("Package", packageSchema);
