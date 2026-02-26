import mongoose from "mongoose";

const carServiceSchema = new mongoose.Schema(
  {
    carBrand: {
      type: String,
      trim: true,
    },
    carName: {
      type: String,
      trim: true,
    },
    model: {
      type: String,
      trim: true,
    },
    modification: {
      type: String,
      trim: true,
    },
    image: {
      type: String,
      trim: true, // URL ya image path store karne ke liye
    },
      serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceName", // Reference to the ServiceName schema
    },
  },
  { timestamps: true }
);

const CarService = mongoose.model("CarService", carServiceSchema);
export default CarService;
