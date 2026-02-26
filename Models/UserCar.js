import mongoose from "mongoose";

const userCarSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User",},
    carId: { type: mongoose.Schema.Types.ObjectId, ref: "ServiceCar", },
    brandId: { type: mongoose.Schema.Types.ObjectId, ref: "Brand", }, // Added
    brandName: { type: String, }, // Added
    registrationNumber: { type: String, },
    fuelType: { type: String, },
    variant: { type: String, },
    seater: { type: String, }, 
  },
  { timestamps: true }
);

const UserCar = mongoose.model("UserCar", userCarSchema);
export default UserCar;
