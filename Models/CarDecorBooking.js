import mongoose from 'mongoose';

const carDecorBookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    cardecorProductId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CardecorProduct',
    },
    cardecorProduct: {
      _id: { type: mongoose.Schema.Types.ObjectId },
      name: { type: String },
      image: { type: String }, // only store URL
    },
    location: {
      address: { type: String },
      lat: { type: Number },
      lng: { type: Number },
    },
    bookingDate: { type: Date, },
    note: { type: String },
    advancePaid: { type: Number, default: 0 },
    transactionId: { type: String, default: null },
    paymentStatus: { type: String, default: 'pending' }, // pending or paid
    bookingStatus: { type: String, default: 'confirmed' }, // confirmed by default
    type: { type: String, default: 'carDecor' },
  },
  { timestamps: true }
);

export default mongoose.model('CarDecorBooking', carDecorBookingSchema);
