import mongoose from "mongoose";

const serviceBookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    carServiceId: { // Store car service details directly
      type: mongoose.Schema.Types.ObjectId,
      ref: "CarService",
    },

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

    // 🆕 Location
    location: {
      address: {
        type: String,
      },
      lat: {
        type: Number,
      },
      lng: {
        type: Number,
      },
    },

    bookingDate: {
      type: Date,
    },

    note: {
      type: String,
      trim: true,
    },

    subTotal: { type: Number },
    total: { type: Number },

    modeOfService: {
      type: String,
    },

    // 🛻 Pickup Details
    isPickup: { type: Boolean, default: false },
    pickupDate: { type: Date },
    pickupTime: { type: String },
    pickupStatus: {
      type: String,
      enum: ["pending", "picked", "completed"],
      default: "pending",
    },

    modeOfPayment: {
      type: String,
      enum: ["online", "cash"],
    },

    transactionId: String,

    paymentStatus: {
      type: String,
      enum: ["paid", "pending"],
      default: "pending",
    },

    bookingStatus: {
      type: String,
      enum: ["confirmed", "completed", "cancelled"],
      default: "confirmed",
    },
     proofImages: [{
      type: String, // Store URLs of images uploaded to Cloudinary
      trim: true
    }],
  },
  { timestamps: true }
);

export default mongoose.model("ServiceBooking", serviceBookingSchema);
