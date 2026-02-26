import mongoose from 'mongoose';

const cardecorProductSchema = new mongoose.Schema(
  {
    cardecorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Cardecor', // References the Cardecor model
    },
    name: {
      type: String,
    },
    description: {
      type: String,
    },
    price: {
      type: Number,
    },
    features: {
      type: [String], // An array of strings for features
    },
    image: {
      public_id: {
        type: String,
      },
      url: {
        type: String,
      },
    },
  },
  { timestamps: true } // Adds createdAt and updatedAt fields
);

export default mongoose.model("CardecorProduct", cardecorProductSchema);
