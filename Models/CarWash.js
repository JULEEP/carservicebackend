import mongoose from 'mongoose';

const { Schema } = mongoose;

const carWashSchema = new Schema({
  washName: {
    type: String,
    enum: ['Basic Wash', 'Premium Wash', 'Deluxe Wash'], // You can customize the options here
  },
  price: {
    type: Number,
  },
  benefits: [
    {
      type: String,
    },
  ],
  seater: {
    type: String, // You can store it as a string, e.g., "4 Seater", "7 Seater"
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active', // Default is 'active'
  },
  image: {
    type: Object, // Change to Object to store public_id and url
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

const CarWash = mongoose.model('CarWash', carWashSchema);
export default CarWash;
