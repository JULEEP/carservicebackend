import CarService from "../Models/CarService.js";
import ServiceName from "../Models/ServiceName.js";
import cloudinary from "../config/cloudinary.js";




export const createCarService = async (req, res) => {
  try {
    const {
      carBrand,
      carName,
      model,
      modification,
      serviceId, // Adding serviceId as input
    } = req.body;

    let imageUrl = ''; // Default empty string if no image

    // If file is uploaded
    if (req.files && req.files.image) {
      const file = req.files.image;

      // Upload image to Cloudinary
      const uploadResult = await cloudinary.uploader.upload(file.tempFilePath, {
        folder: "car-services", // Folder name in Cloudinary
      });

      imageUrl = uploadResult.secure_url; // Get the secure URL of the uploaded image
    }

    // Validate if the serviceId exists in the ServiceName collection
    const service = await ServiceName.findById(serviceId);
    if (!service) {
      return res.status(400).json({
        success: false,
        message: "Invalid serviceId. Service not found.",
      });
    }

    // Create a new car service entry with serviceId
    const newCarService = new CarService({
      carBrand,
      carName,
      model,
      modification,
      image: imageUrl, // Save the Cloudinary URL here
      serviceId,  // Store serviceId to associate with the ServiceName
    });

    await newCarService.save();

    res.status(201).json({
      success: true,
      message: "Car Service created successfully",
      data: newCarService,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create car service",
      error: error.message,
    });
  }
};

// GET ALL CAR SERVICES
export const getAllCarServices = async (req, res) => {
  try {
    const { carBrand, carName, model, modification } = req.query; // Fetching query params

    // Build the query dynamically based on provided query parameters
    const query = {};

    if (carBrand) query.carBrand = { $regex: carBrand, $options: "i" };  // Case-insensitive regex search for carBrand
    if (carName) query.carName = { $regex: carName, $options: "i" };      // Case-insensitive regex search for carName
    if (model) query.model = model;                                       // Exact match for model
    if (modification) query.modification = { $regex: modification, $options: "i" }; // Case-insensitive regex search for modification

    // Fetch car services based on the dynamic query
    const carServices = await CarService.find(query);

    // If no car services found
    if (carServices.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No car services found",
      });
    }

    // Map the result and return only the required fields, including _id
    const services = carServices.map(service => ({
      _id: service._id,       // Include the _id field
      carBrand: service.carBrand,
      carName: service.carName,
      model: service.model,
      modification: service.modification,
      image: service.image,
    }));

    // Return the result as a JSON response
    res.status(200).json({
      success: true,
      count: services.length,
      data: services,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch car services",
      error: error.message,
    });
  }
};


export const getAllCarServicesWithoutfilter = async (req, res) => {
  try {
    // Fetch all car services without any filter
    const carServices = await CarService.find();

    // If no car services found
    if (carServices.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No car services found",
      });
    }

    // Map the result and return only required fields
    const services = carServices.map(service => ({
      _id: service._id,
      carBrand: service.carBrand,
      carName: service.carName,
      model: service.model,
      modification: service.modification,
      image: service.image,
    }));

    // Send response
    res.status(200).json({
      success: true,
      count: services.length,
      data: services,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch car services",
      error: error.message,
    });
  }
};
