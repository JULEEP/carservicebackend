import mongoose from "mongoose";

const subServiceSchema = new mongoose.Schema(
  {
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceName",
    },
    subServiceName: {
      type: String,
    },
  },
  { timestamps: true }
);

export default mongoose.model("SubService", subServiceSchema);
