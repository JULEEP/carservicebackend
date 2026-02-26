import mongoose from "mongoose";

const maintenanceSchema = new mongoose.Schema(
  {
    status: { type: Boolean, default: false }, // true = maintenance mode on
    message: { type: String, default: "Under Maintenance" },
  },
  { timestamps: true }
);

const Maintenance = mongoose.model("Maintenance", maintenanceSchema);
export default Maintenance;
