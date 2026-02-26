import mongoose from 'mongoose';

const cardecorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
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
  { timestamps: true } // Automatically adds createdAt and updatedAt fields
);

export default mongoose.model("Cardecor", cardecorSchema);
