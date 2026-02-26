import mongoose from "mongoose";

const carWashBookingSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User",  },
    carWashId: { type: mongoose.Schema.Types.ObjectId, ref: "CarWash",  },
    carWash: {
      _id: { type: mongoose.Schema.Types.ObjectId },
      name: { type: String },
      image: { type: String },
      seater: { type: Number },
      // price removed, we now use advancePaid
    },
    location: {
      address: { type: String },
      lat: { type: Number },
      lng: { type: Number },
    },
    bookingDate: { type: Date,  },
    note: { type: String },
    modeOfPayment: { type: String },
    transactionId: { type: String },
    total: { type: Number, default: 0 }, // total will be advancePaid
    advancePaid: { type: Number, default: 0 }, // ✅ new field
    paymentStatus: { type: String, default: "pending" },
    modeOfService: { type: String },
    type: { type: String, default: "" },
    pickupDate: { type: Date },
    pickupTime: { type: String },
    pickupStatus: { type: String, default: "pending" },
  },
  { timestamps: true }
);

const CarWashBooking = mongoose.model("CarWashBooking", carWashBookingSchema);
export default CarWashBooking;
