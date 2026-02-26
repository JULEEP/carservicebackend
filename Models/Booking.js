import mongoose from 'mongoose';

const { Schema } = mongoose;

const bookingSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User', 
  },
  carId: {
    type: Schema.Types.ObjectId,
    ref: 'Car',
  },
  rentalStartDate: {
    type: String,  // Store as string "YYYY-MM-DD"
  },
  rentalEndDate: {
    type: String,  // Store as string "YYYY-MM-DD"
  },
  from: {
    type: String,  // Store time in "hh:mm AM/PM" format
  },
  to: {
    type: String,  // Store time in "hh:mm AM/PM" format
  },
  deliveryDate: {
    type: String, // Store as string (e.g., "2025-09-01")
  },
  deliveryTime: {
    type: String, // Store time as string (e.g., "8:00 PM")
  },
  totalPrice: {
    type: Number,
  },
     isCarWash: { type: Boolean, default: false },
    carWashAmount: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'completed', 'active'],
    default: 'pending',
  },
  deposit: {
  type: String,
  default: '',  // empty string by default
},

  sendAvailabilitySms: { type: Boolean, default: false },  // <-- Add this field

depositeProof: [
  {
    url: { type: String, required: true },
    label: { type: String, enum: ['depositeFront', 'depositeBack'], required: true },
  }
],

carImagesBeforePickup: [
  {
    url: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now }
  }
],

carReturnImages: [
  {
    url: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now }
  }
],


 returnDetails: [
  {
    name: { type: String },
    email: { type: String },
    mobile: { type: String },
    alternativeMobile: { type: String },
    returnTime: { type: String },
    returnDate: { type: Date },
    delayTime: { type: Number },
    delayDay: { type: Number },
    returnOTP: { type: String }, // ✅ Added this
    createdAt: { type: Date, default: Date.now }
  }
],

extensions: [
  {
    extendDeliveryDate: String,
    extendDeliveryTime: String,
    hours: Number,
    amount: Number,
    transactionId: String,
    extendedAt: {
      type: Date,
      default: Date.now
    }
  }
],


carReplacementHistory: [
  {
    oldCarId: { type: Schema.Types.ObjectId, ref: 'Car' },
    newCarId: { type: Schema.Types.ObjectId, ref: 'Car' },
    replacedAt: { type: Date, default: Date.now },
    paymentAdjustment: { type: Number, default: 0 },
    extraPaymentRequired: { type: Boolean, default: false },
    staffPaymentDue: { type: Number, default: 0 },
    staffPaymentStatus: { type: String, default: 'pending' },
    transactionId: { type: String },
    paymentStatus: { type: String, enum: ['pending', 'paid'] },
  }
],


customerTookCar: {
  name: String,
  mobile: String,
  image: String,
  uploadedAt: Date,
},
  paymentStatus: {
    type: String,
    enum: ['pending', 'Pending', 'Paid', 'unpaid', 'Partial', 'Cash on Delivery'],
    default: 'pending',
  },
  totalRemainingPayment: { type: Number, default: 0 },
  delayedPaymentProof: {
  url: String,
  uploadedAt: Date
},
  depositPDF: {
  type: String,
  default: null,
},

  isAnyDepositeProof: { type: Boolean, default: false },
finalBookingPDF: {
  type: String,
  default: null
},
  pickupLocation: {
    type: {
      address: { type: String },
      coordinates: {
        type: [Number], // [longitude, latitude]
      },
    },
  },
  dropLocation: {
    type: {
      address: { type: String },
      coordinates: {
        type: [Number], // [longitude, latitude]
      },
    },
  },
  otp: {
    type: Number,
  },
   amount: {
    type: Number,
  },
      advancePaymentAmount: { type: Number, default: 0 },
    isAdvancePayment: { type: Boolean, default: false },
    completePayment: { type: Boolean, default: false },
       // 🆕 Added fields for partial payment tracking
    advancePayment: {
      type: Number,
      default: 0,
    },
    remainingAmount: {
      type: Number,
      default: 0,
    },
    isAdvancePayment: {
      type: Boolean,
      default: false,
    },
  returnOTP: {
  type: String,
  default: null,
},
transactionId: {
  type: String,
},
advancePaidStatus: {
    type: Boolean,
    default: false, // Default to false, i.e., not paid
  },

  depositAmount: {
  type: Number, // auto ₹1000/day if deposit empty
  default: 0,
},
totalPaidNow: { type: Number, default: 0 }, // ✅ NEW FIELD
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;
