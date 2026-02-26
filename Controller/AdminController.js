
import Admin from "../Models/Admin.js";
import jwt from 'jsonwebtoken'; // For JWT token generation
import dotenv from 'dotenv';
import User from "../Models/User.js";
import Staff from '../Models/Staff.js'
import Booking from "../Models/Booking.js";
//import twilio from 'twilio';
import Notification from "../Models/Notification.js";
import moment from "moment";
import Brand from "../Models/brand.js";
import cloudinary from "../config/cloudinary.js";
import ServiceCar from "../Models/ServiceCar.js";
import Maintenance from "../Models/Maintenance.js";
import ServicePlan from "../Models/ServicePlan.js";
import ServiceName from "../Models/ServiceName.js";
import mongoose from "mongoose";
import SubService from "../Models/SubService.js";
import Package from "../Models/Package.js";
import UserCar from "../Models/UserCar.js";
import CarWash from "../Models/CarWash.js";
import Cardecor from "../Models/Cardecor.js";
import CardecorProduct from "../Models/CardecorProduct.js";
import fs from "fs";
import CarRentalCategory from "../Models/CarRentalCategory.js";



dotenv.config();


// Twilio credentials (store in .env ideally)
// const accountSid = 'AC6dbc0f86b6481658d4b4bc471d1dfb32';
// const authToken = '724cbf82d7e3c8a0462efb98ba713d4a';
// const twilioPhone = '+19123489710';

// const client = twilio(accountSid, authToken);

// 🔢 Generate 4-digit OTP
const generateOTP = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

export const registerAdmin = async (req, res) => {
  try {
    const { name, email, mobile, password, confirmPassword } = req.body;

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    // Check if admin already exists
    const adminExist = await Admin.findOne({ $or: [{ email }, { mobile }] });
    if (adminExist) {
      return res.status(400).json({ message: 'Admin with this email or mobile already exists!' });
    }

    // Create new admin without password hashing
    const newAdmin = new Admin({
      name,
      email,
      mobile,
      password, // Storing password as plain text (not recommended in production)
    });

    await newAdmin.save();

    // Generate JWT token
    const token = jwt.sign(
      { id: newAdmin._id },
      process.env.JWT_SECRET_KEY,
      { expiresIn: '1h' }
    );

    return res.status(201).json({
      message: 'Admin registered successfully',
      token,
      admin: {
        _id: newAdmin._id,
        name: newAdmin.name,
        email: newAdmin.email,
        mobile: newAdmin.mobile,
        createdAt: newAdmin.createdAt,
        updatedAt: newAdmin.updatedAt,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};




// Update Admin Controller (No bcrypt)
export const updateAdmin = async (req, res) => {
  try {
    const adminId = req.params.id;
    const { password, confirmPassword, ...otherFields } = req.body;

    // If password fields are provided, validate them
    if ((password || confirmPassword) && password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    // Include password only if it's being updated
    if (password) {
      otherFields.password = password;
    }

    const updatedAdmin = await Admin.findByIdAndUpdate(
      adminId,
      { ...otherFields },
      { new: true }
    );

    if (!updatedAdmin) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    return res.status(200).json({
      message: 'Admin updated successfully',
      admin: {
        _id: updatedAdmin._id,
        name: updatedAdmin.name,
        email: updatedAdmin.email,
        mobile: updatedAdmin.mobile,
        password: updatedAdmin.password, // ⚠️ visible only for internal/testing use
        updatedAt: updatedAdmin.updatedAt,
      },
    });
  } catch (error) {
    console.error('Update admin error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};


export const loginAdmin = async (req, res) => {
  const { mobile, password } = req.body;

  // Validate input
  if (!mobile || !password) {
    return res.status(400).json({ error: "Mobile number and password are required" });
  }

  try {
    // Find admin by mobile number
    const admin = await Admin.findOne({ mobile });

    if (!admin) {
      return res.status(404).json({ error: "Admin with this mobile number does not exist" });
    }

    // Compare password with plain text (no hashing)
    if (admin.password !== password) {
      return res.status(400).json({ error: "Invalid password" });
    }

    // Generate JWT token
    const token = jwt.sign({ id: admin._id }, process.env.JWT_SECRET_KEY, { expiresIn: '1h' });

    return res.status(200).json({
      message: "Login successful",
      token,
      admin: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        mobile: admin.mobile,
        createdAt: admin.createdAt,
        updatedAt: admin.updatedAt,
      }
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "Login failed",
      details: error.message
    });
  }
};



// Get All Users Controller
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find();

    return res.status(200).json({
      message: 'Users retrieved successfully!',
      users: users.map(user => ({
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        profileImage: user.profileImage || 'default-profile-image.jpg',
      })),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};



export const updateUser = async (req, res) => {
  try {
    const userId = req.params.userId;
    const {
      name,
      email,
      mobile,
      profileImage,
      aadharStatus,       // 👈 new input for aadharCard status
      licenseStatus       // 👈 new input for drivingLicense status
    } = req.body;

    // Prepare the update object dynamically
    const updateData = {
      ...(name && { name }),
      ...(email && { email }),
      ...(mobile && { mobile }),
      ...(profileImage && { profileImage }),
    };

    // Nested updates (documents)
    if (aadharStatus) {
      updateData['documents.aadharCard.status'] = aadharStatus;
    }

    if (licenseStatus) {
      updateData['documents.drivingLicense.status'] = licenseStatus;
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found!' });
    }

    return res.status(200).json({
      message: 'User updated successfully!',
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        mobile: updatedUser.mobile,
        profileImage: updatedUser.profileImage || 'default-profile-image.jpg',
        aadharStatus: updatedUser.documents?.aadharCard?.status,
        licenseStatus: updatedUser.documents?.drivingLicense?.status
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};




// Delete User Controller
export const deleteUser = async (req, res) => {
  try {
    const userId = req.params.userId;

    const deletedUser = await User.findByIdAndDelete(userId);

    if (!deletedUser) {
      return res.status(404).json({ message: 'User not found!' });
    }

    return res.status(200).json({ message: 'User deleted successfully!' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};


// Get All Staff - Full Details
export const getAllStaff = async (req, res) => {
  try {
    const staffList = await Staff.find(); // No filtering or projection

    return res.status(200).json({
      message: 'All staff members retrieved successfully!',
      staff: staffList,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};


// Update Staff Controller
// Update Staff Controller (All Fields)
export const updateStaff = async (req, res) => {
  try {
    const staffId = req.params.id;

    const updatedStaff = await Staff.findByIdAndUpdate(
      staffId,
      { ...req.body }, // Spread all fields
      { new: true }
    );

    if (!updatedStaff) {
      return res.status(404).json({ message: 'Staff not found!' });
    }

    return res.status(200).json({
      message: 'Staff updated successfully!',
      staff: updatedStaff,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};




// Delete Staff Controller
export const deleteStaff = async (req, res) => {
  try {
    const staffId = req.params.id;

    const deletedStaff = await Staff.findByIdAndDelete(staffId);

    if (!deletedStaff) {
      return res.status(404).json({ message: 'Staff not found!' });
    }

    return res.status(200).json({ message: 'Staff deleted successfully!' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};



export const updateBookingStatus = async (req, res) => {
  try {
    const bookingId = req.params.bookingId; // booking ID from URL
    const { status } = req.body; // new status from request body

    // Find the booking by ID with car populated (needed to update car.bookedStatus)
    const booking = await Booking.findById(bookingId).populate('carId');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found!' });
    }

    // Update the status
    booking.status = status;

    // Save the updated booking first
    await booking.save();

    // Agar status 'completed' hua hai, toh bookedStatus array se message remove kar do
    if (status.toLowerCase() === 'completed') {
      const car = booking.carId;

      if (car) {
        // Format the message the same way as in createBooking
        const formattedStartDate = moment(booking.rentalStartDate).format("DD MMM YYYY");
        const formattedEndDate = moment(booking.rentalEndDate).format("DD MMM YYYY");

        const messageToRemove = `📅 Booked from ${formattedStartDate} (${booking.from}) to ${formattedEndDate} (${booking.to})`;

        if (Array.isArray(car.bookedStatus)) {
          car.bookedStatus = car.bookedStatus.filter(msg => msg !== messageToRemove);
          await car.save();
        }
      }
    }

    return res.status(200).json({
      message: 'Booking status updated successfully!',
      booking,
    });
  } catch (error) {
    console.error('Error updating booking status:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const updateBookingPaymentStatus = async (req, res) => {
  try {
    const bookingId = req.params.bookingId;
    const { paymentStatus, amount } = req.body;

    // Find the booking
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found!' });
    }

    // Update payment status
    if (paymentStatus) booking.paymentStatus = paymentStatus;

    // If amount is updated, update both amount and totalPrice
    if (amount !== undefined) {
      booking.amount = amount;
      booking.totalPrice = amount; // 👈 sync totalPrice with amount
    }

    // Save changes
    await booking.save();

    return res.status(200).json({
      message: 'Booking updated successfully!',
      booking,
    });
  } catch (error) {
    console.error('Error updating booking:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};



// Delete booking controller for Admin
export const deleteBooking = async (req, res) => {
  try {
    const bookingId = req.params.bookingId; // booking ID from URL

    // Find and delete the booking
    const deletedBooking = await Booking.findByIdAndDelete(bookingId);

    if (!deletedBooking) {
      return res.status(404).json({ message: 'Booking not found!' });
    }

    return res.status(200).json({
      message: 'Booking deleted successfully!',
      deletedBooking,
    });
  } catch (error) {
    console.error('Error deleting booking:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};



// Get admin profile
export const getAdminProfile = async (req, res) => {
  try {
    const { adminId } = req.params;

    // Find admin by ID
    const admin = await Admin.findById(adminId).select('-__v'); // Remove __v field

    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    // Send profile data
    return res.status(200).json({
      message: 'Admin profile fetched successfully',
      admin,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};


// Update admin profile
export const updateAdminProfile = async (req, res) => {
  try {
    const { adminId } = req.params;
    const { name, email, mobile } = req.body;

    // Find admin by ID and update
    const updatedAdmin = await Admin.findByIdAndUpdate(
      adminId,
      { name, email, mobile },
      { new: true, runValidators: true, context: 'query' }
    ).select('-__v');

    if (!updatedAdmin) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    return res.status(200).json({
      message: 'Admin profile updated successfully',
      admin: updatedAdmin,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};


export const addStaffByAdmin = async (req, res) => {
  try {
    const { name, email, mobile, address, role, status } = req.body;

    // Check for existing staff with same email or mobile
    const staffExist = await Staff.findOne({ $or: [{ email }, { mobile }] });
    if (staffExist) {
      return res.status(400).json({ message: 'Staff with this email or mobile already exists!' });
    }

    // Create new staff (without OTP)
    const newStaff = new Staff({
      name,
      email,
      mobile,
      address,
      role: role || 'staff',
      status: status || 'active',
      createdBy: 'admin',
    });

    await newStaff.save();

    return res.status(201).json({
      success: true,
      message: 'Staff added successfully',
      staff: {
        _id: newStaff._id,
        name: newStaff.name,
        email: newStaff.email,
        mobile: newStaff.mobile,
        role: newStaff.role,
        status: newStaff.status
      }
    });

  } catch (error) {
    console.error('Add Staff Error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};


export const getAllNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find().sort({ createdAt: -1 }); // latest first
    res.status(200).json({ notifications });
  } catch (err) {
    console.error("❌ Error fetching notifications:", err);
    res.status(500).json({ message: "Failed to fetch notifications" });
  }
};



export const deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const deleted = await Notification.findByIdAndDelete(notificationId);

    if (!deleted) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.status(200).json({
      message: 'Notification deleted successfully',
      notificationId,
    });
  } catch (err) {
    console.error("❌ Error deleting notification:", err);
    res.status(500).json({ message: "Failed to delete notification" });
  }
};




// CREATE BRAND
export const createBrand = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ message: "Brand name is required" });
    }

    if (!req.files || !req.files.image) {
      return res.status(400).json({ message: "Brand image is required" });
    }

    // Upload image to Cloudinary
    const uploadedImage = await cloudinary.uploader.upload(req.files.image.tempFilePath, {
      folder: "brands",
    });

    const brand = new Brand({
      name,
      image: uploadedImage.secure_url,
    });

    await brand.save();

    return res.status(201).json({
      message: "Brand created successfully!",
      brand,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// GET ALL BRANDS
export const getAllBrands = async (req, res) => {
  try {
    const brands = await Brand.find().sort({ createdAt: -1 });
    return res.status(200).json({ brands });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// EDIT BRAND
export const updateBrand = async (req, res) => {
  try {
    const { brandId } = req.params;
    const { name } = req.body;

    const brand = await Brand.findById(brandId);
    if (!brand) {
      return res.status(404).json({ message: "Brand not found" });
    }

    if (name) brand.name = name;

    // Update image if provided
    if (req.files && req.files.image) {
      const uploadedImage = await cloudinary.uploader.upload(req.files.image.tempFilePath, {
        folder: "brands",
      });
      brand.image = uploadedImage.secure_url;
    }

    await brand.save();

    return res.status(200).json({
      message: "Brand updated successfully!",
      brand,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// DELETE BRAND
export const deleteBrand = async (req, res) => {
  try {
    const { brandId } = req.params;

    const brand = await Brand.findByIdAndDelete(brandId);

    if (!brand) {
      return res.status(404).json({ message: "Brand not found" });
    }

    return res.status(200).json({ message: "Brand deleted successfully!" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};



// Create a Service Car
export const createServiceCar = async (req, res) => {
  try {
    const { brandId, name } = req.body;

    if (!req.files || !req.files.image) {
      return res.status(400).json({ message: "Image is required" });
    }

    // Upload image to Cloudinary
    const uploadedImage = await cloudinary.uploader.upload(req.files.image.tempFilePath, {
      folder: "servicecars",
    });

    const serviceCar = new ServiceCar({
      brandId,
      name,
      image: uploadedImage.secure_url,
    });

    await serviceCar.save();

    res.status(201).json({
      message: "Service Car created successfully!",
      serviceCar,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Get all Service Cars
export const getAllServiceCars = async (req, res) => {
  try {
    const serviceCars = await ServiceCar.find().populate("brandId", "name");
    res.status(200).json({
      message: "Service Cars fetched successfully",
      serviceCars,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Edit Service Car
export const editServiceCar = async (req, res) => {
  try {
    const { id } = req.params;
    const { brandId, name } = req.body;

    const serviceCar = await ServiceCar.findById(id);
    if (!serviceCar) {
      return res.status(404).json({ message: "Service Car not found" });
    }

    if (req.files && req.files.image) {
      const uploadedImage = await cloudinary.uploader.upload(req.files.image.tempFilePath, {
        folder: "servicecars",
      });
      serviceCar.image = uploadedImage.secure_url;
    }

    if (brandId) serviceCar.brandId = brandId;
    if (name) serviceCar.name = name;

    await serviceCar.save();

    res.status(200).json({
      message: "Service Car updated successfully",
      serviceCar,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Delete Service Car
export const deleteServiceCar = async (req, res) => {
  try {
    const { id } = req.params;

    const serviceCar = await ServiceCar.findByIdAndDelete(id);
    if (!serviceCar) {
      return res.status(404).json({ message: "Service Car not found" });
    }

    res.status(200).json({
      message: "Service Car deleted successfully",
      serviceCar,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};


// Get Service Cars by Brand
export const getServiceCarsByBrand = async (req, res) => {
  try {
    const { brandId, brandName } = req.query;

    if (!brandId && !brandName) {
      return res.status(400).json({
        message: "Please provide either brandId or brandName in query",
        isSuccessfull: false,
      });
    }

    let brandFilter = {};
    if (brandId) {
      brandFilter._id = brandId;
    } else if (brandName) {
      brandFilter.name = { $regex: new RegExp(brandName, "i") }; // case-insensitive search
    }

    // Find the brand first
    const brand = await Brand.findOne(brandFilter);
    if (!brand) {
      return res.status(404).json({
        message: "Brand not found",
        isSuccessfull: false,
      });
    }

    // Find service cars for that brand
    const serviceCars = await ServiceCar.find({ brandId: brand._id }).populate("brandId", "name");

    res.status(200).json({
      message: `Service Cars for brand ${brand.name} fetched successfully`,
      serviceCars,
      brandName: brand.name,
      brandId: brand._id,
      isSuccessfull: true,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
      isSuccessfull: false,
    });
  }
};



// Set maintenance mode
export const setMaintenance = async (req, res) => {
  try {
    const { status, message } = req.body;

    let maintenance = await Maintenance.findOne();
    if (!maintenance) {
      maintenance = new Maintenance({ status, message });
    } else {
      maintenance.status = status;
      maintenance.message = message;
    }

    await maintenance.save();

    res.status(200).json({
      message: "Maintenance status updated",
      isSuccessfull: true,
      maintenance,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", isSuccessfull: false, error: error.message });
  }
};

// Get maintenance status
// Get maintenance status
export const getMaintenanceStatus = async (req, res) => {
  try {
    let maintenance = await Maintenance.findOne();
    if (!maintenance) {
      maintenance = new Maintenance(); // default values
    }

    // Format the response to directly return the fields at the top level
    res.status(200).json({
      message: "Maintenance status fetched",
      maintenance: maintenance.status, // Directly return the maintenance status
      message: maintenance.message, // Directly return the message
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", isSuccessfull: false, error: error.message });
  }
};




// Create service plan
// Create a new service plan
export const createServicePlan = async (req, res) => {
  try {
    const { serviceId, brandId, modelId, fuelType, variant, price, description } = req.body;

    // Validate required fields
    if (!serviceId || !mongoose.Types.ObjectId.isValid(serviceId)) {
      return res.status(400).json({ success: false, message: "Valid serviceId is required" });
    }
    if (!brandId || !mongoose.Types.ObjectId.isValid(brandId)) {
      return res.status(400).json({ success: false, message: "Valid brandId is required" });
    }
    if (!modelId || !mongoose.Types.ObjectId.isValid(modelId)) {
      return res.status(400).json({ success: false, message: "Valid modelId is required" });
    }
    if (!fuelType || !price) {
      return res.status(400).json({ success: false, message: "fuelType and price are required" });
    }
    if (!description) {
      return res.status(400).json({ success: false, message: "description is required" });
    }

    // Create a new service plan
    const plan = new ServicePlan({ 
      serviceId, 
      brandId, 
      modelId, 
      fuelType, 
      variant, 
      price,
      description // Adding the description here
    });

    // Save the service plan to the database
    await plan.save();

    // Respond with success
    res.status(201).json({
      success: true,
      message: "Service plan created successfully",
      plan
    });

  } catch (error) {
    console.error("Create ServicePlan Error:", error);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};
// Get all service plans
export const getAllServicePlans = async (req, res) => {
  try {
    const plans = await ServicePlan.find()
      .populate('serviceId', 'serviceName serviceType')
      .populate('brandId', 'name')
      .populate('modelId', 'name');

    res.status(200).json({
      success: true,
      count: plans.length,
      plans
    });

  } catch (error) {
    console.error("Get ServicePlans Error:", error);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// Get service plan by ID
export const getServicePlanById = async (req, res) => {
  try {
    const servicePlan = await ServicePlan.findById(req.params.id)
      .populate('brandId', 'name')
      .populate('modelId', 'name');
    
    if (!servicePlan) {
      return res.status(404).json({ error: 'Service plan not found' });
    }
    
    res.status(200).json({
      success: true,
      data: servicePlan
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update service plan
export const updateServicePlan = async (req, res) => {
  try {
    const { brandId, modelId } = req.body;

    // Check brand exists if updating
    if (brandId) {
      const brand = await Brand.findById(brandId);
      if (!brand) {
        return res.status(400).json({ error: 'Brand not found' });
      }
    }

    // Check model exists if updating
    if (modelId) {
      const model = await ServiceCar.findById(modelId);
      if (!model) {
        return res.status(400).json({ error: 'Model not found' });
      }
    }

    const servicePlan = await ServicePlan.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )
      .populate('brandId', 'name')
      .populate('modelId', 'name');
    
    if (!servicePlan) {
      return res.status(404).json({ error: 'Service plan not found' });
    }
    
    res.status(200).json({
      success: true,
      data: servicePlan
    });

  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Delete service plan
export const deleteServicePlan = async (req, res) => {
  try {
    const servicePlan = await ServicePlan.findByIdAndDelete(req.params.id);
    
    if (!servicePlan) {
      return res.status(404).json({ error: 'Service plan not found' });
    }
    
    res.status(200).json({
      success: true,
      message: 'Service plan deleted successfully'
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};



// Get all service plan names with serviceType and id
export const getAllServicePlanNames = async (req, res) => {
  try {
    const servicePlans = await ServicePlan.find()
      .select('serviceName serviceType'); // serviceName aur serviceType select

    // Map response to include _id, serviceName, serviceType
    const plans = servicePlans.map(plan => ({
      id: plan._id,
      serviceName: plan.serviceName,
      serviceType: plan.serviceType
    }));

    res.status(200).json({
      success: true,
      count: plans.length,
      plans
    });

  } catch (error) {
    console.error("Get Service Plan Names Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};



export const createServiceName = async (req, res) => {
  try {
    const { serviceName, included } = req.body;  // included array ko bhi destructure kar liya

    if (!serviceName) {
      return res.status(400).json({ success: false, message: "serviceName is required" });
    }

    // Express-fileupload me file req.files me hoti hai
    if (!req.files || !req.files.image) {
      return res.status(400).json({ success: false, message: "Service image is required" });
    }

    const file = req.files.image; // Ye actual file object
    const existing = await ServiceName.findOne({ serviceName });
    if (existing) {
      return res.status(400).json({ success: false, message: "Service name already exists" });
    }

    // Cloudinary upload
    const uploadResult = await cloudinary.uploader.upload(file.tempFilePath, {
      folder: "service-images",
    });

    const service = new ServiceName({
      serviceName,
      image: {
        public_id: uploadResult.public_id,
        url: uploadResult.secure_url,
      },
      included: included || [], // Add included array to the service
    });

    await service.save();

    return res.status(201).json({
      success: true,
      message: "Service created successfully",
      service,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


export const updateServiceName = async (req, res) => {
  try {
    const { serviceName, included } = req.body;  // Now serviceName and included are extracted from request body
    const { serviceNameId } = req.params;  // Extract serviceNameId from request params

    // Validate serviceNameId
    if (!serviceNameId) {
      return res.status(400).json({ success: false, message: "serviceNameId is required" });
    }

    // Find the service by ID
    const service = await ServiceName.findById(serviceNameId);
    if (!service) {
      return res.status(404).json({ success: false, message: "Service not found" });
    }

    // If new image is uploaded
    let imageData = service.image;  // Default to existing image data
    if (req.files && req.files.image) {
      const file = req.files.image;

      // Upload the new image to Cloudinary
      const uploadResult = await cloudinary.uploader.upload(file.tempFilePath, {
        folder: "service-images",
      });

      // Update image data if new image is uploaded
      imageData = {
        public_id: uploadResult.public_id,
        url: uploadResult.secure_url,
      };
    }

    // Update serviceName if provided, otherwise keep it unchanged
    if (serviceName) {
      service.serviceName = serviceName;  // Update serviceName if new value is provided
    }

    // Update only the included field, leaving other fields untouched
    if (included) {
      service.included = included || [];  // Update included array if provided, otherwise keep it unchanged
    }

    // Update image data if changed (if new image is uploaded)
    service.image = imageData;

    // Save the updated service to the database
    await service.save();

    // Return the updated service in response
    return res.status(200).json({
      success: true,
      message: "Service updated successfully",
      service,
    });

  } catch (error) {
    console.error('Error updating service:', error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};



export const deleteServiceName = async (req, res) => {
  try {
    const { serviceNameId } = req.params;

    if (!serviceNameId) {
      return res.status(400).json({
        success: false,
        message: "serviceNameId is required"
      });
    }

    // Find & delete the service in one step
    const service = await ServiceName.findByIdAndDelete(serviceNameId);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found"
      });
    }

    // Delete image from Cloudinary if exists
    if (service.image && service.image.public_id) {
      await cloudinary.uploader.destroy(service.image.public_id);
    }

    return res.status(200).json({
      success: true,
      message: "Service deleted successfully"
    });

  } catch (error) {
    console.error("Delete service error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete service",
      error: error.message
    });
  }
};


// Get all service names
export const getAllServiceNames = async (req, res) => {
  try {
    const services = await ServiceName.find();

    res.status(200).json({
      success: true,
      count: services.length,
      services
    });

  } catch (error) {
    console.error("Get Service Names Error:", error);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};



export const createSubService = async (req, res) => {
  try {
    const { serviceId, subServiceName } = req.body;

    if (!serviceId || !subServiceName) {
      return res
        .status(400)
        .json({ success: false, message: "serviceId and subServiceName are required" });
    }

    // Check if the serviceId exists
    const service = await ServiceName.findById(serviceId);
    if (!service) {
      return res.status(404).json({ success: false, message: "Service not found" });
    }

    // Check for duplicate subService under the same service
    const existingSubService = await SubService.findOne({ serviceId, subServiceName });
    if (existingSubService) {
      return res
        .status(400)
        .json({ success: false, message: "SubService name already exists for this service" });
    }

    const subService = new SubService({ serviceId, subServiceName });
    await subService.save();

    return res.status(201).json({
      success: true,
      message: "SubService created successfully",
      subService,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};



export const getSubServices = async (req, res) => {
  try {
    const { serviceId } = req.query;
    const { userId } = req.params;

    if (!serviceId) {
      return res.status(400).json({
        success: false,
        message: "serviceId query parameter is required",
      });
    }

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "userId param is required",
      });
    }

    // 1️⃣ Check service
    const service = await ServiceName.findById(serviceId);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    // 2️⃣ Get user
    const user = await User.findById(userId);
    if (!user || !user.currentCar) {
      return res.status(404).json({
        success: false,
        message: "User or current car not found",
      });
    }

    // 3️⃣ Find user car
    const userCar = await UserCar.findById(user.currentCar);
    if (!userCar) {
      return res.status(404).json({
        success: false,
        message: "UserCar not found",
      });
    }

    const carId = userCar.carId; // ✅ REAL carId (ServiceCar)

    // 4️⃣ Fetch subservices
    const subServices = await SubService.find({ serviceId });

    // 5️⃣ Attach ONLY matching car packages
    const subServicesWithPackages = await Promise.all(
      subServices.map(async (subService) => {
        const packages = await Package.find({
          subServiceId: subService._id,
          carId: carId, // ✅ car match
        });

        // ❌ No packages → don't show subservice
        if (!packages || packages.length === 0) {
          return null;
        }

        return {
          ...subService.toObject(),
          packages,
        };
      })
    );

    // 6️⃣ Remove null subservices
    const filteredSubServices = subServicesWithPackages.filter(Boolean);

    return res.status(200).json({
      success: true,
      carId,
      subServices: filteredSubServices,
    });
  } catch (error) {
    console.error("Error fetching subservices:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


export const createPackage = async (req, res) => {
  try {
    const {
      serviceId,
      subServiceId,
      carId, // 👈 NEW
      packageName,
      price,
      offerPrice,
      benefits,
      ratings,
    } = req.body;

    // Required fields check
    if (!serviceId || !subServiceId || !carId || !packageName || !price) {
      return res.status(400).json({
        success: false,
        message:
          "serviceId, subServiceId, carId, packageName and price are required",
      });
    }

    // Check service
    const service = await ServiceName.findById(serviceId);
    if (!service) {
      return res
        .status(404)
        .json({ success: false, message: "Service not found" });
    }

    // Check subservice
    const subService = await SubService.findById(subServiceId);
    if (!subService) {
      return res
        .status(404)
        .json({ success: false, message: "SubService not found" });
    }

    // ✅ Check car exists
    const serviceCar = await ServiceCar.findById(carId);
    if (!serviceCar) {
      return res
        .status(404)
        .json({ success: false, message: "Service Car not found" });
    }

    // Image upload (optional)
    let imageData = {};
    if (req.files && req.files.image) {
      const file = req.files.image;
      const uploadResult = await cloudinary.uploader.upload(
        file.tempFilePath,
        {
          folder: "package-images",
        }
      );

      imageData = {
        public_id: uploadResult.public_id,
        url: uploadResult.secure_url,
      };
    }

    const packageObj = new Package({
      serviceId,
      subServiceId,
      carId, // 👈 stored here
      packageName,
      price,
      offerPrice,
      image: imageData,
      benefits: benefits || [],
      ratings: ratings || 0,
    });

    await packageObj.save();

    return res.status(201).json({
      success: true,
      message: "Package created successfully",
      package: packageObj,
    });
  } catch (error) {
    console.error("Create package error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};



export const getPackages = async (req, res) => {
  try {
    const { subServiceId } = req.query;

    if (!subServiceId) {
      return res
        .status(400)
        .json({ success: false, message: "subServiceId query parameter is required" });
    }

    // Check if subservice exists
    const subService = await SubService.findById(subServiceId);
    if (!subService) {
      return res.status(404).json({ success: false, message: "SubService not found" });
    }

    // Fetch all packages for the given subServiceId
    const packages = await Package.find({ subServiceId });

    return res.status(200).json({
      success: true,
      packages,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


// Controller to create a car wash
// Controller to create a car wash
export const createCarWash = async (req, res) => {
  try {
    const { washName, price, benefits, seater } = req.body; // No image in the body now

    // Check if required fields are provided
    if (!washName || !price || !seater) {
      return res.status(400).json({ message: "washName, price, seater are required" });
    }

    // Check if image file is provided
    if (!req.files || !req.files.image) {
      return res.status(400).json({ message: "Image file is required" });
    }

    // Image upload to Cloudinary
    const file = req.files.image;  // Assuming `image` is the name of the field in the form

    // Upload the image to Cloudinary
    const uploadResult = await cloudinary.uploader.upload(file.tempFilePath, {
      folder: "car-washes", // Optional: Save the image in a folder named 'car-washes'
    });

    // Create a new car wash record
    const newCarWash = new CarWash({
      washName,
      price,
      benefits,
      seater,
      status: 'active',  // Default status is 'active'
      image: { // Now storing the object containing both public_id and url
        public_id: uploadResult.public_id,
        url: uploadResult.secure_url,
      },
    });

    // Save the car wash
    const savedCarWash = await newCarWash.save();

    res.status(201).json({
      message: "Car wash created successfully",
      isSuccessfull: true,
      carWash: savedCarWash,
    });
  } catch (error) {
    console.error("Error creating car wash:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
      isSuccessfull: false,
    });
  }
};



export const updateCarWash = async (req, res) => {
  try {
    const { carWashId } = req.params; // CarWash ID from URL
    const { washName, price, benefits, seater, status } = req.body;

    // Find car wash by ID
    const carWash = await CarWash.findById(carWashId);
    if (!carWash) {
      return res.status(404).json({ message: "Car wash not found", isSuccessfull: false });
    }

    // Update fields if provided
    if (washName) carWash.washName = washName;
    if (price) carWash.price = price;
    if (benefits) carWash.benefits = benefits;
    if (seater) carWash.seater = seater;
    if (status) carWash.status = status;

    // Handle image update if new image is uploaded
    if (req.files && req.files.image) {
      const file = req.files.image;

      // Delete previous image from Cloudinary if exists
      if (carWash.image && carWash.image.public_id) {
        await cloudinary.uploader.destroy(carWash.image.public_id);
      }

      // Upload new image
      const uploadResult = await cloudinary.uploader.upload(file.tempFilePath, {
        folder: "car-washes",
      });

      carWash.image = {
        public_id: uploadResult.public_id,
        url: uploadResult.secure_url,
      };
    }

    // Save updates
    const updatedCarWash = await carWash.save();

    res.status(200).json({
      message: "Car wash updated successfully",
      isSuccessfull: true,
      carWash: updatedCarWash,
    });

  } catch (error) {
    console.error("Error updating car wash:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
      isSuccessfull: false,
    });
  }
};



export const deleteCarWash = async (req, res) => {
  try {
    const { carWashId } = req.params;

    // Find and delete the car wash
    const carWash = await CarWash.findByIdAndDelete(carWashId);
    if (!carWash) {
      return res.status(404).json({ message: "Car wash not found", isSuccessfull: false });
    }

    // Delete image from Cloudinary if exists
    if (carWash.image && carWash.image.public_id) {
      await cloudinary.uploader.destroy(carWash.image.public_id);
    }

    res.status(200).json({
      message: "Car wash deleted successfully",
      isSuccessfull: true,
    });

  } catch (error) {
    console.error("Error deleting car wash:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
      isSuccessfull: false,
    });
  }
};



// Controller to get all car washes
export const getAllCarWashes = async (req, res) => {
  try {
    const carWashes = await CarWash.find();

    if (carWashes.length === 0) {
      return res.status(404).json({ message: "No car washes found" });
    }

    res.status(200).json({
      message: "Car washes retrieved successfully",
      isSuccessfull: true,
      carWashes,
    });
  } catch (error) {
    console.error("Error fetching car washes:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
      isSuccessfull: false,
    });
  }
};


// Controller to get a single car wash by carWashId
export const getCarWashById = async (req, res) => {
  try {
    const { carWashId } = req.params; // Get carWashId from URL params

    // Step 1: Find the car wash by carWashId
    const carWash = await CarWash.findById(carWashId);

    if (!carWash) {
      return res.status(404).json({ message: "Car wash not found", isSuccessfull: false });
    }

    // Step 2: Return the found car wash
    return res.status(200).json({
      message: "Car wash details retrieved successfully",
      isSuccessfull: true,
      carWash,
    });
  } catch (error) {
    console.error("Error in getCarWashById:", error);
    return res.status(500).json({
      message: "Server error",
      error: error.message,
      isSuccessfull: false,
    });
  }
};



// Controller to create a new cardecor
export const createCardecor = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: "Name is required" });
    }

    // Check if image is provided
    if (!req.files || !req.files.image) {
      return res.status(400).json({ success: false, message: "Image is required" });
    }

    const file = req.files.image;

    // Check if the cardecor already exists
    const existingCardecor = await Cardecor.findOne({ name });
    if (existingCardecor) {
      return res.status(400).json({ success: false, message: "Cardecor with this name already exists" });
    }

    // Upload image to Cloudinary
    const uploadResult = await cloudinary.uploader.upload(file.tempFilePath, {
      folder: "cardecor-images",
    });

    // Create a new cardecor
    const cardecor = new Cardecor({
      name,
      image: {
        public_id: uploadResult.public_id,
        url: uploadResult.secure_url,
      },
    });

    // Save cardecor to the database
    await cardecor.save();

    return res.status(201).json({
      success: true,
      message: "Cardecor created successfully",
      cardecor,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


export const updateCardecor = async (req, res) => {
  try {
    const { cardecorId } = req.params;
    const { name } = req.body;

    // Find the cardecor
    const cardecor = await Cardecor.findById(cardecorId);
    if (!cardecor) {
      return res.status(404).json({ success: false, message: "Cardecor not found" });
    }

    // Update name if provided
    if (name) {
      // Check for duplicate name
      const existing = await Cardecor.findOne({ name, _id: { $ne: cardecorId } });
      if (existing) {
        return res.status(400).json({ success: false, message: "Cardecor with this name already exists" });
      }
      cardecor.name = name;
    }

    // Update image if provided
    if (req.files && req.files.image) {
      const file = req.files.image;

      // Delete old image from Cloudinary
      if (cardecor.image?.public_id) {
        await cloudinary.uploader.destroy(cardecor.image.public_id);
      }

      // Upload new image
      const uploadResult = await cloudinary.uploader.upload(file.tempFilePath, {
        folder: "cardecor-images",
      });

      cardecor.image = {
        public_id: uploadResult.public_id,
        url: uploadResult.secure_url,
      };
    }

    // Save updates
    await cardecor.save();

    return res.status(200).json({
      success: true,
      message: "Cardecor updated successfully",
      cardecor,
    });
  } catch (error) {
    console.error("Update Cardecor Error:", error);
    return res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ----------------------
// 🔹 Delete Cardecor
// ----------------------
export const deleteCardecor = async (req, res) => {
  try {
    const { cardecorId } = req.params;

    const cardecor = await Cardecor.findById(cardecorId);
    if (!cardecor) {
      return res.status(404).json({ success: false, message: "Cardecor not found" });
    }

    // Delete image from Cloudinary
    if (cardecor.image?.public_id) {
      await cloudinary.uploader.destroy(cardecor.image.public_id);
    }

    // Delete cardecor from DB
    await Cardecor.findByIdAndDelete(cardecorId);

    return res.status(200).json({
      success: true,
      message: "Cardecor deleted successfully",
    });
  } catch (error) {
    console.error("Delete Cardecor Error:", error);
    return res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// Controller to get all cardecors
export const getAllCardecor = async (req, res) => {
  try {
    const cardecors = await Cardecor.find();
    return res.status(200).json({
      success: true,
      message: "Cardecors fetched successfully",
      cardecors,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};



// Create Cardecor Product
export const createCardecorProduct = async (req, res) => {
  try {
    const { cardecorId, name, description, price, features } = req.body;

    if (!cardecorId || !name || !description || !price || !features) {
      return res.status(400).json({
        success: false,
        message: "All fields are required: cardecorId, name, description, price, features",
      });
    }

    // Validate if the cardecorId exists in the database
    const cardecor = await Cardecor.findById(cardecorId);
    if (!cardecor) {
      return res.status(400).json({
        success: false,
        message: "Cardecor with the given ID does not exist",
      });
    }

    // Check if the image is provided
    if (!req.files || !req.files.image) {
      return res.status(400).json({
        success: false,
        message: "Image is required",
      });
    }

    const file = req.files.image;

    // Upload image to Cloudinary
    const uploadResult = await cloudinary.uploader.upload(file.tempFilePath, {
      folder: "cardecor-products-images",
    });

    // Create the new cardecor product
    const cardecorProduct = new CardecorProduct({
      cardecorId,
      name,
      description,
      price,
      features,
      image: {
        public_id: uploadResult.public_id,
        url: uploadResult.secure_url,
      },
    });

    // Save the product
    await cardecorProduct.save();

    return res.status(201).json({
      success: true,
      message: "Cardecor product created successfully",
      cardecorProduct,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};



export const updateCardecorProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    const { cardecorId, name, description, price, features } = req.body;

    // 🔎 Find existing product
    const product = await CardecorProduct.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Cardecor product not found",
      });
    }

    // ✅ If cardecorId is being updated, validate it
    if (cardecorId) {
      const cardecor = await Cardecor.findById(cardecorId);
      if (!cardecor) {
        return res.status(400).json({
          success: false,
          message: "Invalid cardecorId",
        });
      }
      product.cardecorId = cardecorId;
    }

    // ✏️ Update fields if provided
    if (name) product.name = name;
    if (description) product.description = description;
    if (price) product.price = price;
    if (features) product.features = features;

    // 🖼️ Update image if new image provided
    if (req.files?.image) {
      // delete old image from cloudinary
      if (product.image?.public_id) {
        await cloudinary.uploader.destroy(product.image.public_id);
      }

      const uploadResult = await cloudinary.uploader.upload(
        req.files.image.tempFilePath,
        { folder: "cardecor-products-images" }
      );

      product.image = {
        public_id: uploadResult.public_id,
        url: uploadResult.secure_url,
      };
    }

    await product.save();

    return res.status(200).json({
      success: true,
      message: "Cardecor product updated successfully",
      cardecorProduct: product,
    });

  } catch (error) {
    console.error("UPDATE CARDECOR PRODUCT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};



export const deleteCardecorProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await CardecorProduct.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Cardecor product not found",
      });
    }

    // 🧹 Delete image from Cloudinary
    if (product.image?.public_id) {
      await cloudinary.uploader.destroy(product.image.public_id);
    }

    await CardecorProduct.findByIdAndDelete(productId);

    return res.status(200).json({
      success: true,
      message: "Cardecor product deleted successfully",
    });

  } catch (error) {
    console.error("DELETE CARDECOR PRODUCT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


// Get all Cardecor Products
export const getAllCardecorProducts = async (req, res) => {
  try {
    const cardecorProducts = await CardecorProduct.find().populate('cardecorId'); // Populate cardecorId to get Cardecor details
    return res.status(200).json({
      success: true,
      message: "Cardecor products fetched successfully",
      cardecorProducts,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};




// Get Cardecor Products by CardecorId (category)
export const getCardecorProductsByCategory = async (req, res) => {
  try {
    // Extract cardecorId from the query parameter
    const { cardecorId } = req.query;


    // Find Cardecor Products for the provided cardecorId
    const cardecorProducts = await CardecorProduct.find({ cardecorId }).populate('cardecorId');

    if (cardecorProducts.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No products found for this CardecorId",
      });
    }

    // Return the products if found
    return res.status(200).json({
      success: true,
      message: "Cardecor products fetched successfully",
      cardecorProducts,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};



export const createCarRentalCategory = async (req, res) => {
  try {
    const { name } = req.body;

    // 1️⃣ Validation
    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Category name is required"
      });
    }

    let imageUrl = "";

    // 2️⃣ Upload image to Cloudinary
    if (req.files && req.files.image) {
      const file = req.files.image;

      const upload = await cloudinary.uploader.upload(file.tempFilePath, {
        folder: "car-rental-categories",
      });

      imageUrl = upload.secure_url;

      // remove temp file
      fs.unlinkSync(file.tempFilePath);
    } else {
      return res.status(400).json({
        success: false,
        message: "Category image is required"
      });
    }

    // 3️⃣ Save to DB
    const category = await CarRentalCategory.create({
      name,
      image: imageUrl
    });

    return res.status(201).json({
      success: true,
      message: "Car rental category created successfully",
      data: category
    });

  } catch (error) {
    console.error("Create car rental category error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create car rental category",
      error: error.message
    });
  }
};



export const getAllCarRentalCategories = async (req, res) => {
  try {
    const categories = await CarRentalCategory.find()
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Car rental categories fetched successfully",
      data: categories
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};



export const updateCarRentalCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { name } = req.body;

    // 1️⃣ Find the category
    const category = await CarRentalCategory.findById(categoryId);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found"
      });
    }

    // 2️⃣ Update name if provided
    if (name) category.name = name;

    // 3️⃣ Update image if file provided
    if (req.files && req.files.image) {
      const file = req.files.image;
      const upload = await cloudinary.uploader.upload(file.tempFilePath, {
        folder: "car-rental-categories",
      });
      category.image = upload.secure_url;

      // remove temp file
      fs.unlinkSync(file.tempFilePath);
    }

    // 4️⃣ Save changes
    await category.save();

    return res.status(200).json({
      success: true,
      message: "Car rental category updated successfully",
      data: category
    });

  } catch (error) {
    console.error("Update car rental category error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update car rental category",
      error: error.message
    });
  }
};



export const deleteCarRentalCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;

    // 1️⃣ Find the category
    const category = await CarRentalCategory.findById(categoryId);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found"
      });
    }

    // 2️⃣ Remove the category
    await category.remove();

    return res.status(200).json({
      success: true,
      message: "Car rental category deleted successfully"
    });

  } catch (error) {
    console.error("Delete car rental category error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete car rental category",
      error: error.message
    });
  }
};
