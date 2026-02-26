import mongoose from "mongoose";

const commonBookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    carRentalCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CarRentalCategory",
    },

    vehicleType: {
      type: String,
    },

    startDate: {
      type: Date,
    },

    endDate: {
      type: Date,
    },

    advancePaid: {
      type: Number,
      default: 0
    },

    transactionId: {
      type: String,
      default: null
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid"],
      default: "pending"
    },

    razorpayStatus: {
      type: String,
      default: ""
    },

    bookingStatus: {
      type: String,
      enum: ["pending", "confirmed", "cancelled"],
      default: "confirmed" // ✅ Default booking status is confirmed
    },
     carRentalCategoryName: { type: String, },
    carRentalCategoryImage: { type: String },            

  },
  { timestamps: true }
);

export default mongoose.model("CommonBooking", commonBookingSchema);
