// models/contactModel.js
import mongoose from 'mongoose';

// Define the Contact Schema
const contactSchema = new mongoose.Schema({
  name: {
    type: String,
  },
  email: {
    type: String,
    lowercase: true,
  },
  message: {
    type: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Create the Contact model
const Contact = mongoose.model('Contact', contactSchema);

export default Contact;
