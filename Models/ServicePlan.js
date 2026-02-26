import mongoose from 'mongoose';

const servicePlanSchema = new mongoose.Schema({
  serviceId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'ServiceName', 
  }, // reference to serviceName
  brandId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Brand', 
  },
  modelId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'ServiceCar', 
  },
  fuelType: { type: String, },
  variant: { type: String },
  price: { type: Number,  },
  description: { type: String }, // Added description field
}, {
  timestamps: true
});

const ServicePlan = mongoose.model('ServicePlan', servicePlanSchema);

export default ServicePlan;
