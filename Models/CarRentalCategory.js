import mongoose from "mongoose";

const carRentalCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true
    },
    image: {
      type: String,
    }
  },
  { timestamps: true }
);

const CarRentalCategory = mongoose.model(
  "CarRentalCategory",
  carRentalCategorySchema
);

export default CarRentalCategory;
