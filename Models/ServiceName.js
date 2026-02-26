import mongoose from 'mongoose';

const serviceNameSchema = new mongoose.Schema(
  {
    serviceName: {
      type: String,
    },
    image: {
      public_id: String,
      url: String,
    },
     included: {
      type: [String], // Array of strings
    },
  },
  { timestamps: true }
);

export default mongoose.model("ServiceName", serviceNameSchema);
