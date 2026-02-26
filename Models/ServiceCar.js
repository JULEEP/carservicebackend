import mongoose from 'mongoose';

const serviceCarSchema = new mongoose.Schema(
  {
    brandId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Brand',
    },
    name: {
      type: String,
    },
    image: {
      type: String, // Cloudinary या कोई URL
    },
  },
  { timestamps: true }
);

const ServiceCar = mongoose.model('ServiceCar', serviceCarSchema);
export default ServiceCar;
