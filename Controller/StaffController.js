import jwt from 'jsonwebtoken'; // For JWT token generation
import dotenv from 'dotenv';
import Staff from '../Models/Staff.js';
import multer from 'multer'; // Import multer for file handling
import path from 'path';  // To resolve file paths
import Booking from '../Models/Booking.js';
import cloudinary from '../config/cloudinary.js';
import User from '../Models/User.js';
import puppeteer from 'puppeteer';
//import twilio from 'twilio';
import ejs from 'ejs';
import fs from 'fs';
import { fileURLToPath } from 'url';
import axios from 'axios';
import FormData from 'form-data';
import https from 'https';
import moment from 'moment';
import Car from '../Models/Car.js';
import CommonBooking from '../Models/CommonBooking.js';
import CarWashBooking from '../Models/CarWashBooking.js';
import CarDecorBooking from '../Models/CarDecorBooking.js';
import ServiceBooking from '../Models/ServiceBooking.js';
import ServiceName from '../Models/ServiceName.js';




// Twilio credentials (store in .env ideally)
// const accountSid = 'AC6dbc0f86b6481658d4b4bc471d1dfb32';
// const authToken = '724cbf82d7e3c8a0462efb98ba713d4a';
// const twilioPhone = '+19123489710';

// const accountSid = 'AC6dbc0f86b6481658d4b4bc471d1dfb32';
// const authToken = 'c623dd368248f84be06e643750fae2f0'; // 🔒 Replace with actual
// const twilioPhone = '+19123489710';


// Get __dirname in ES module
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

//const client = twilio(accountSid, authToken);

// 🔢 Generate 4-digit OTP
const generateOTP = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

// Set up storage for profile images using Multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/profiles'); // Specify folder to store uploaded files
  },
  filename: function (req, file, cb) {
    // Set the filename for the uploaded file
    cb(null, Date.now() + '-' + file.originalname); // Add timestamp to avoid conflicts
  },
});

// Filter to ensure only image files can be uploaded
const fileFilter = (req, file, cb) => {
  const fileTypes = /jpeg|jpg|png/;
  const extname = fileTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = fileTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    return cb(new Error('Invalid file type. Only JPG, JPEG, and PNG files are allowed.'));
  }
};

// Initialize multer
const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Limit file size to 5MB
  fileFilter: fileFilter,
});


// Staff Registration Controller
export const registerStaff = async (req, res) => {
  try {
    const { name, email, mobile } = req.body;

    // Check if staff already exists
    const staffExist = await Staff.findOne({ $or: [{ email }, { mobile }] });
    if (staffExist) {
      return res.status(400).json({ message: 'Staff with this email or mobile already exists!' });
    }

    // Create a new staff member
    const newStaff = new Staff({
      name,
      email,
      mobile,
    });

    // Save the staff to the database
    await newStaff.save();

    // Generate JWT token for the staff member
    const token = jwt.sign({ id: newStaff._id }, process.env.JWT_SECRET_KEY, { expiresIn: '1h' });

    return res.status(201).json({ message: 'Staff Registration successful', token });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const loginStaff = async (req, res) => {
  const { mobile } = req.body;

  if (!mobile) {
    return res.status(400).json({ error: "Mobile number is required" });
  }

  try {
    const staff = await Staff.findOne({ mobile });

    if (!staff) {
      return res.status(404).json({ error: "Mobile number is not registered" });
    }

    // 🔐 Set static OTP to '1234'
    const otp = "1234";

    // ⏳ Set OTP expiry to 30 seconds from now
    const expiry = Date.now() + 30 * 1000;
    staff.otp = otp;
    staff.otpExpires = expiry;
    await staff.save();

    // 📲 Send OTP via Twilio (Commented out for now)
    /*
    const message = await client.messages.create({
      body: `Your OTP is ${otp}. It is valid for 30 seconds.`,
      from: twilioPhone,
      to: `+91${mobile}`
    });

    console.log(`OTP sent to ${mobile}: SID ${message.sid}`);
    */

    return res.status(200).json({
      message: "OTP sent successfully",
      otp, // For dev/testing; remove in production
      expiresIn: 30,
      staff: {
        _id: staff._id,
        name: staff.name,
        email: staff.email,
        mobile: staff.mobile,
        profileImage: staff.profileImage || 'default-profile.jpg',
      }
    });

  } catch (error) {
    console.error("OTP send error:", error);
    return res.status(500).json({ error: "Failed to send OTP", details: error.message });
  }
};



// 🔁 Resend OTP for Staff
// export const resendStaffOTP = async (req, res) => {
//   const { mobile } = req.body;

//   if (!mobile) {
//     return res.status(400).json({ error: "Mobile number is required" });
//   }

//   try {
//     const staff = await Staff.findOne({ mobile });

//     if (!staff) {
//       return res.status(404).json({ error: "Mobile number is not registered" });
//     }

//     // 🕒 Optional Cooldown Check: Don’t allow resend if last OTP still active
//     if (staff.otpExpires && Date.now() < staff.otpExpires - 15000) {
//       return res.status(429).json({ error: "Please wait a few seconds before requesting another OTP." });
//     }

//     // 🔐 Generate new OTP
//     const otp = generateOTP();
//     const expiry = Date.now() + 30 * 1000; // 30 seconds

//     // Save new OTP
//     staff.otp = otp;
//     staff.otpExpires = expiry;
//     await staff.save();

//     // 📲 Send OTP via Twilio
//     const message = await client.messages.create({
//       body: `Your new OTP is ${otp}. It is valid for 30 seconds.`,
//       from: twilioPhone,
//       to: `+91${mobile}`
//     });

//     console.log(`Resent OTP to ${mobile}: SID ${message.sid}`);

//     return res.status(200).json({
//       message: "OTP resent successfully",
//       otp, // ⚠️ For dev/testing only — remove in production
//       expiresIn: 30,
//       staff: {
//         _id: staff._id,
//         name: staff.name,
//         email: staff.email,
//         mobile: staff.mobile,
//         profileImage: staff.profileImage || 'default-profile.jpg',
//       }
//     });

//   } catch (error) {
//     console.error("Resend OTP error:", error);
//     return res.status(500).json({ error: "Failed to resend OTP", details: error.message });
//   }
// };



export const verifyStaffOtp = async (req, res) => {
  const { otp } = req.body;

  if (!otp) {
    return res.status(400).json({ error: "OTP is required" });
  }

  try {
    // 🔍 Find staff with matching OTP and valid expiry
    const staff = await Staff.findOne({
      otp,
      otpExpires: { $gt: Date.now() }
    });

    if (!staff) {
      return res.status(401).json({ error: "Invalid or expired OTP" });
    }

    // ✅ Clear OTP fields
    staff.otp = null;
    staff.otpExpires = null;
    await staff.save();

    // 🔐 Generate JWT token for authenticated session
    const token = jwt.sign({ id: staff._id }, process.env.JWT_SECRET_KEY, { expiresIn: '1h' });

    return res.status(200).json({
      message: "OTP verified successfully",
      token,
      staff: {
        _id: staff._id,
        name: staff.name,
        email: staff.email,
        mobile: staff.mobile,
        profileImage: staff.profileImage || 'default-profile.jpg',
        createdAt: staff.createdAt,
        updatedAt: staff.updatedAt,
      }
    });

  } catch (error) {
    console.error("OTP verification failed:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Staff Controller (GET Staff)
export const getStaff = async (req, res) => {
  try {
    const staffId = req.params.id;  // Get the staff ID from request params

    // Find staff member by ID
    const staff = await Staff.findById(staffId);

    if (!staff) {
      return res.status(404).json({ message: 'Staff not found!' });
    }

    return res.status(200).json({
      message: 'Staff details retrieved successfully!', // Message to confirm successful retrieval
      id: staff._id,         // Include the staff ID in the response
      name: staff.name,
      email: staff.email,
      mobile: staff.mobile,
      profileImage: staff.profileImage || 'default-profile-image.jpg', // Include profile image (or default if none)
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};


// Staff Controller (Update Staff)
export const updateStaff = [
  upload.single('profileImage'),  // 'profileImage' is the field name in the Form Data
  async (req, res) => {
    try {
      const staffId = req.params.id;  // Get the staff ID from request params
      const { name, email, mobile } = req.body;  // Get the fields to update from request body

      // Find the staff member by ID
      const staff = await Staff.findById(staffId);

      if (!staff) {
        return res.status(404).json({ message: 'Staff not found!' });
      }

      // Check if a profile image is uploaded and update the profileImage field
      const profileImage = req.file ? `/uploads/profiles/${req.file.filename}` : staff.profileImage;

      // Update the staff member's details
      staff.name = name || staff.name;
      staff.email = email || staff.email;
      staff.mobile = mobile || staff.mobile;
      staff.profileImage = profileImage;  // Update profile image if provided

      // Save the updated staff member to the database
      await staff.save();

      return res.status(200).json({
        message: 'Staff updated successfully',
        staff: {
          id: staff._id,
          name: staff.name,
          email: staff.email,
          mobile: staff.mobile,
          profileImage: staff.profileImage, // Include the updated profile image
        },
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Server error' });
    }
  },
];


// Staff Controller (CREATE Staff Profile)
export const createStaffProfile = [
  upload.single('profileImage'),  // 'profileImage' is the field name in the Form Data
  async (req, res) => {
    try {
      const staffId = req.params.staffId; // Get staffId from params

      // Check if the staff already exists by staffId
      const existingStaff = await Staff.findById(staffId);

      if (!existingStaff) {
        return res.status(404).json({ message: 'Staff not found!' });
      }

      // If a profile image is uploaded, update the profileImage field
      const profileImage = req.file ? `/uploads/profiles/${req.file.filename}` : existingStaff.profileImage;

      // Update the staff's profile image
      existingStaff.profileImage = profileImage;

      // Save the updated staff to the database
      await existingStaff.save();

      return res.status(200).json({
        message: 'Staff profile image updated successfully!',
        staff: {
          id: existingStaff._id,
          profileImage: existingStaff.profileImage,
        },
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Server error' });
    }
  },
];

export const editStaffProfile = async (req, res) => {
  try {
    const staffId = req.params.staffId;

    if (!staffId) {
      return res.status(400).json({ message: 'staffId is required' });
    }

    const staff = await Staff.findById(staffId);
    if (!staff) {
      return res.status(404).json({ message: 'Staff not found!' });
    }

    // Check if profileImage is uploaded
    if (!req.files || !req.files.profileImage) {
      return res.status(400).json({ message: 'No profile image uploaded' });
    }

    const file = req.files.profileImage;

    // Upload to Cloudinary
    const result = await cloudinary.uploader.upload(file.tempFilePath, {
      folder: 'staff-profile-images',
    });

    // Save image URL to staff profile
    staff.profileImage = result.secure_url;

    await staff.save();

    return res.status(200).json({
      message: 'Staff profile image updated successfully!',
      staff: {
        id: staff._id,
        profileImage: staff.profileImage,
      },
    });
  } catch (error) {
    console.error('Error updating staff profile:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Staff Controller (GET Staff Profile)
export const getStaffProfile = async (req, res) => {
  try {
    const staffId = req.params.id;  // Get the staff ID from request params

    // Find staff by ID
    const staff = await Staff.findById(staffId);

    if (!staff) {
      return res.status(404).json({ message: 'Staff not found!' });
    }

    return res.status(200).json({
      id: staff._id,
      name: staff.name,
      email: staff.email,
      mobile: staff.mobile,
      profileImage: staff.profileImage || 'default-profile-image.jpg', // Include profile image (or default if none)
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};



export const getAllBookings = async (req, res) => {
  console.time('⏱️ TOTAL getAllBookings');

  try {
    console.time('📦 DB QUERY');

    const bookings = await Booking.find(
      {},
      {
        userId: 1,
        carId: 1,
        rentalStartDate: 1,
        rentalEndDate: 1,
        from: 1,
        to: 1,
        amount: 1,
        total: 1,
        status: 1,
        paymentStatus: 1,
        transactionId: 1,
        otp: 1,
        returnOTP: 1,
        depositPDF: 1,
        finalBookingPDF: 1,
        advancePaidStatus: 1,
        deposit: 1,
        returnDetails: 1,
        carImagesBeforePickup: 1,
        carReturnImages: 1,
        delayedPaymentProof: 1,
        customerTookCar: 1,
        isAdvancePayment: 1,
        completePayment: 1,
        advancePayment: 1,
        remainingAmount: 1,
        depositAmount: 1,
        totalRemainingPayment: 1,
        isCarWash: 1,
        carWashAmount: 1,
        createdAt: 1,
        updatedAt: 1,
        carReplacementHistory: 1
      }
    )
      .populate('userId', 'name email')
      .populate(
        'carId',
        'carName model year pricePerHour pricePerDay extendedPrice description delayPerHour delayPerDay vehicleNumber availability location carType fuel branch seats type status carImage carDocs runningStatus'
      )
      // ✅ populate replacement cars (ONLY carName & carImage)
      .populate('carReplacementHistory.oldCarId', 'carName carImage')
      .populate('carReplacementHistory.newCarId', 'carName carImage')
      .lean({ virtuals: false });

    console.timeEnd('📦 DB QUERY');
    console.log(`📊 Total bookings fetched: ${bookings.length}`);

    // ----------------------------

    console.time('🧠 FORMAT BOOKINGS');

    const formattedBookings = bookings.map((booking) => {
      const car = booking.carId;

      return {
        _id: booking._id,
        userId: booking.userId,
        carId: car ? car._id : null,
        rentalStartDate: booking.rentalStartDate,
        rentalEndDate: booking.rentalEndDate,
        from: booking.from,
        to: booking.to,
        totalPrice: booking.amount,
        total: booking.total,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        transactionId: booking.transactionId,
        otp: booking.otp,
        returnOTP: booking.returnOTP,
        depositPDF: booking.depositPDF,
        finalBookingPDF: booking.finalBookingPDF,
        advancePaidStatus: booking.advancePaidStatus,
        deposit: booking.deposit,
        returnDetails: booking.returnDetails,
        carImagesBeforePickup: booking.carImagesBeforePickup,
        carReturnImages: booking.carReturnImages,
        delayedPaymentProof: booking.delayedPaymentProof,
        customerTookCar: booking.customerTookCar,
        pickupLocation: car ? car.location : null,
        isAdvancePayment: booking.isAdvancePayment,
        completePayment: booking.completePayment,
        advancePayment: booking.advancePayment,
        remainingAmount: booking.remainingAmount,
        depositAmount: booking.depositAmount,
        totalRemainingPayment: booking.totalRemainingPayment,
        isCarWash: booking.isCarWash,
        carWashAmount: booking.carWashAmount,
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt,

        // ✅ replacement object as-is
        carReplacementHistory: booking.carReplacementHistory || null,

        car: car
          ? {
              _id: car._id,
              carName: car.carName,
              model: car.model,
              year: car.year,
              pricePerHour: car.pricePerHour,
              pricePerDay: car.pricePerDay,
              extendedPrice: car.extendedPrice || {},
              description: car.description,
              delayPerHour: car.delayPerHour,
              delayPerDay: car.delayPerDay,
              vehicleNumber: car.vehicleNumber,
              availability: car.availability,
              location: car.location,
              carType: car.carType,
              fuel: car.fuel,
              branch: car.branch || {},
              seats: car.seats,
              type: car.type,
              status: car.status,
              carImage: car.carImage,
              carDocs: car.carDocs,
              runningStatus: car.runningStatus,
            }
          : null,
      };
    });

    console.timeEnd('🧠 FORMAT BOOKINGS');
    console.timeEnd('⏱️ TOTAL getAllBookings');

    return res.status(200).json({
      message: 'All bookings retrieved successfully',
      bookings: formattedBookings,
    });

  } catch (err) {
    console.error('❌ Error fetching bookings:', err);
    console.timeEnd('⏱️ TOTAL getAllBookings');

    return res.status(500).json({
      message: 'Error fetching bookings',
      error: err.message,
    });
  }
};



export const getTodaysBookings = async (req, res) => {
  try {
    let queryDate;

    if (req.query.date) {
      const parts = req.query.date.split('/');

      if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);

        queryDate = new Date(year, month, day);

        if (isNaN(queryDate.getTime())) {
          return res.status(400).json({ message: 'Invalid date format. Use yyyy/mm/dd' });
        }
      } else {
        return res.status(400).json({ message: 'Invalid date format. Use yyyy/mm/dd' });
      }
    } else {
      queryDate = new Date();
    }

    const startOfDay = new Date(queryDate.getFullYear(), queryDate.getMonth(), queryDate.getDate());
    const endOfDay = new Date(
      queryDate.getFullYear(),
      queryDate.getMonth(),
      queryDate.getDate(),
      23,
      59,
      59,
      999
    );

    const dateString = queryDate.toISOString().split('T')[0];

    const bookings = await Booking.find({
      $or: [
        { createdAt: { $gte: startOfDay, $lte: endOfDay } },
        { rentalStartDate: dateString },
      ],
    })
      .populate('userId', 'name email')
      .populate('carId');

    const formattedBookings = bookings.map((booking) => {
      const car = booking.carId;

      return {
        _id: booking._id,
        userId: booking.userId,
        carId: car?._id || null,
        rentalStartDate: booking.rentalStartDate,
        rentalEndDate: booking.rentalEndDate,
        from: booking.from,
        to: booking.to,
        totalPrice: booking.amount,
        total: booking.total,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        transactionId: booking.transactionId,
        otp: booking.otp,
        deposit: booking.deposit,
        delayedPaymentProof: booking.delayedPaymentProof,

        // ✅ ONLY ADD THIS
        customerTookCar: booking.customerTookCar,

        pickupLocation: car?.location || null,
        deliveryDate: booking.deliveryDate,
        deliveryTime: booking.deliveryTime,
        extensions: Array.isArray(booking.extensions)
          ? booking.extensions.map((ext) => ({
              hours: ext.hours,
              amount: ext.amount,
              transactionId: ext.transactionId,
              _id: ext._id,
              extendedAt: ext.extendedAt,
            }))
          : [],
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt,
        car: car
          ? {
              _id: car._id,
              carName: car.carName,
              model: car.model,
              pricePerHour: car.pricePerHour,
              location: car.location,
              carImage: car.carImage,
            }
          : null,
      };
    });

    return res.status(200).json({
      message: `Bookings for ${startOfDay.toLocaleDateString('en-US')} retrieved successfully`,
      bookings: formattedBookings,
    });
  } catch (err) {
    console.error('Error fetching bookings:', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
};

export const getSingleBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findById(bookingId)
      .populate('userId', 'name email mobile documents')
      .populate('carId')
      // ✅ populate replacement cars
      .populate('carReplacementHistory.oldCarId', 'carName carImage')
      .populate('carReplacementHistory.newCarId', 'carName carImage')
      .lean();

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const user = booking.userId;
    const car = booking.carId;

    const formattedBooking = {
      _id: booking._id,

      userId: user
        ? {
            _id: user._id,
            name: user.name,
            email: user.email,
            mobile: user.mobile,
            documents: {
              aadharCard: user.documents?.aadharCard || null,
              drivingLicense: user.documents?.drivingLicense || null,
            },
          }
        : null,

      carId: car?._id || null,
      rentalStartDate: booking.rentalStartDate,
      rentalEndDate: booking.rentalEndDate,
      from: booking.from,
      to: booking.to,
      totalPrice: booking.amount,
      total: booking.total,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
      transactionId: booking.transactionId,
      otp: booking.otp,
      returnOTP: booking.returnOTP,
      deposit: booking.deposit,
      pickupLocation: car?.location || null,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,

      returnDetails: Array.isArray(booking.returnDetails) ? booking.returnDetails : [],
      depositeProof: Array.isArray(booking.depositeProof) ? booking.depositeProof : [],
      carImagesBeforePickup: Array.isArray(booking.carImagesBeforePickup) ? booking.carImagesBeforePickup : [],
      carReturnImages: Array.isArray(booking.carReturnImages) ? booking.carReturnImages : [],

      depositPDF: booking.depositPDF,
      finalBookingPDF: booking.finalBookingPDF,
      deliveryDate: booking.deliveryDate,
      deliveryTime: booking.deliveryTime,

      extensions: Array.isArray(booking.extensions)
        ? booking.extensions.map((ext) => ({
            hours: ext.hours,
            amount: ext.amount,
            transactionId: ext.transactionId,
            _id: ext._id,
            extendedAt: ext.extendedAt,
          }))
        : [],

      // ✅ ADD THIS (replacement info)
      carReplacementHistory: booking.carReplacementHistory || null,

      car: car
        ? {
            _id: car._id,
            carName: car.carName,
            model: car.model,
            year: car.year,
            pricePerHour: car.pricePerHour,
            pricePerDay: car.pricePerDay,
            extendedPrice: car.extendedPrice,
            delayPerHour: car.delayPerHour,
            delayPerDay: car.delayPerDay,
            vehicleNumber: car.vehicleNumber,
            description: car.description,
            availabilityStatus: car.availabilityStatus,
            availability: car.availability,
            carImage: car.carImage,
            carDocs: car.carDocs,
            location: car.location,
            carType: car.carType,
            fuel: car.fuel,
            seats: car.seats,
            type: car.type,
            status: car.status,
          }
        : null,
    };

    return res.status(200).json({
      message: 'Booking retrieved successfully',
      booking: formattedBooking,
    });

  } catch (err) {
    console.error('Error fetching booking:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};




// ✅ Helper function to generate 4-digit return OTP
const generateReturnOTP = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

// Generate styled PDF
// PDF generator
// FIXED PDF generator
const generateStyledPDF = async (user, booking) => {
  const fileName = `booking_${booking._id}.pdf`;
  const outputPath = path.join('uploads', fileName);

  try {
    // Render EJS HTML
    const html = await ejs.renderFile(
      path.join('views', 'booking-pdf.ejs'),
      { user, booking }
    );

    // Launch Puppeteer (same config as your working function)
    const browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage'
      ]
    });

    const page = await browser.newPage();

    // Load HTML
    await page.setContent(html, { waitUntil: 'networkidle0' });

    // Generate PDF
    await page.pdf({
      path: outputPath,
      format: 'A4',
      printBackground: true,
      margin: { top: '15px', bottom: '15px', left: '15px', right: '15px' }
    });

    await browser.close();

    return `/uploads/${fileName}`;

  } catch (err) {
    console.error("PDF generation error:", err);
    throw err;
  }
};

export const verifyBookingOtp = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { otp } = req.body;

    if (!otp) return res.status(400).json({ message: 'OTP is required' });

    const booking = await Booking.findById(bookingId)
      .populate('userId', 'name email mobile documents')
      .populate('carId', 'carName');

    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });

    // Update booking quickly
    booking.status = 'active';
    booking.returnOTP = generateReturnOTP();

    // Generate a **temporary URL** immediately
    const pdfFileName = `booking_${booking._id}.pdf`;
    const pdfUrl = `/uploads/${pdfFileName}`;
    booking.depositPDF = pdfUrl; // assign URL immediately
    await booking.save();

    // Async PDF generation (does not block response)
    (async () => {
      try {
        await generateStyledPDF(booking.userId, booking); // overwrite the file
        console.log('PDF generated in background:', pdfFileName);
      } catch (err) {
        console.error('PDF generation error:', err);
      }
    })();

    // Fast response in <2s
    return res.status(200).json({
      message: 'OTP verified successfully. Booking is now active.',
      bookingId: booking._id,
      status: booking.status,
      returnOTP: booking.returnOTP,
      depositPDF: booking.depositPDF,
    });

  } catch (err) {
    console.error('Error verifying OTP:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};



export const getActiveBookings = async (req, res) => {
  try {
    const { status, date } = req.query;
    const query = {};

    if (status) {
      query.status = status;
    }

    if (date) {
      const startOfDay = new Date(date + 'T00:00:00.000Z');
      const endOfDay = new Date(date + 'T23:59:59.999Z');
      query.createdAt = {
        $gte: startOfDay,
        $lte: endOfDay,
      };
    }

    const bookings = await Booking.find(query)
      .populate('userId', 'name email mobile documents')
      .populate('carId');

    const formattedBookings = bookings.map((booking) => ({
      _id: booking._id,
      userId: booking.userId
        ? {
            _id: booking.userId._id,
            name: booking.userId.name,
            email: booking.userId.email,
            mobile: booking.userId.mobile,
            documents: {
              aadharCard: booking.userId.documents?.aadharCard || null,
              drivingLicense: booking.userId.documents?.drivingLicense || null,
            },
          }
        : {},
      carId: booking.carId ? booking.carId._id : null,
      rentalStartDate: booking.rentalStartDate,
      rentalEndDate: booking.rentalEndDate,
      from: booking.from,
      to: booking.to,
      totalPrice: booking.amount,
      total: booking.total,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
      otp: booking.otp,
      deposit: booking.deposit,
      delayedPaymentProof: booking.delayedPaymentProof,
      depositPDF: booking.depositPDF || null, // ✅ Include deposit PDF here
      finalBookingPDF: booking.finalBookingPDF || null, // ✅ NEW
      pickupLocation: booking.carId ? booking.carId.location : null,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
      returnDetails: Array.isArray(booking.returnDetails) ? booking.returnDetails : [],
      depositeProof: Array.isArray(booking.depositeProof) ? booking.depositeProof : [],
      carImagesBeforePickup: Array.isArray(booking.carImagesBeforePickup) ? booking.carImagesBeforePickup : [],
      carReturnImages: Array.isArray(booking.carReturnImages) ? booking.carReturnImages : [],
       deliveryDate: booking.deliveryDate,
      deliveryTime: booking.deliveryTime,
      extensions: Array.isArray(booking.extensions)
        ? booking.extensions.map((ext) => ({
            hours: ext.hours,
            amount: ext.amount,
            transactionId: ext.transactionId,
            _id: ext._id,
            extendedAt: ext.extendedAt,
          }))
        : [],
      car: booking.carId
        ? {
            _id: booking.carId._id,
            carName: booking.carId.carName,
            model: booking.carId.model,
            year: booking.carId.year,
            pricePerHour: booking.carId.pricePerHour,
            pricePerDay: booking.carId.pricePerDay,
            extendedPrice: booking.carId.extendedPrice,
            delayPerHour: booking.carId.delayPerHour,
            delayPerDay: booking.carId.delayPerDay,
            vehicleNumber: booking.carId.vehicleNumber,
            description: booking.carId.description,
            availabilityStatus: booking.carId.availabilityStatus,
            availability: booking.carId.availability,
            carImage: booking.carId.carImage,
            location: booking.carId.location,
            carType: booking.carId.carType,
            fuel: booking.carId.fuel,
            seats: booking.carId.seats,
            type: booking.carId.type,
            status: booking.carId.status,
          }
        : {},
    }));

    return res.status(200).json({
      message: 'Bookings retrieved successfully',
      bookings: formattedBookings,
    });
  } catch (err) {
    console.error('Error fetching bookings:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};




export const getCompletedBookings = async (req, res) => {
  try {
    // Find bookings where status is 'completed'
    const bookings = await Booking.find({ status: 'completed' })
      .populate('userId', 'name email documents')
      .populate('carId');

    const formattedBookings = bookings.map(booking => {
      const rentalStart = new Date(booking.rentalStartDate);
      const rentalEnd = new Date(booking.rentalEndDate);

      const formatTime12Hour = (date) => {
        const options = { hour: 'numeric', minute: '2-digit', hour12: true };
        return date.toLocaleTimeString('en-US', options);
      };

      return {
        _id: booking._id,
        userId: {
          _id: booking.userId._id,
          name: booking.userId.name,
          email: booking.userId.email,
          documents: {
            aadharCard: booking.userId.documents?.aadharCard || null,
            drivingLicense: booking.userId.documents?.drivingLicense || null,
          }
        },
        carId: booking.carId._id,
        rentalStartDate: rentalStart.toLocaleDateString('en-US'),
        rentalEndDate: rentalEnd.toLocaleDateString('en-US'),
        from: formatTime12Hour(rentalStart),
        to: formatTime12Hour(rentalEnd),
        totalPrice: booking.amount,
        total: booking.total,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        otp: booking.otp,
        deposit: booking.deposit,
        pickupLocation: booking.carId.location || null,
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt,
        car: {
          _id: booking.carId._id,
          carName: booking.carId.carName,
          model: booking.carId.model,
          pricePerHour: booking.carId.pricePerHour,
          location: booking.carId.location,
          carImage: booking.carId.carImage,
        }
      };
    });

    return res.status(200).json({
      message: 'Completed bookings retrieved successfully',
      bookings: formattedBookings,
    });

  } catch (err) {
    console.error('Error fetching completed bookings:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};



export const getBookingStatistics = async (req, res) => {
  try {
    const currentYear = new Date().getFullYear();

    // Aggregate bookings by status and month
    const statistics = await Booking.aggregate([
      {
        $match: {
          status: { $in: ['completed', 'failed'] },
          createdAt: {
            $gte: new Date(`${currentYear}-01-01`),
            $lt: new Date(`${currentYear + 1}-01-01`),
          },
        },
      },
      {
        $group: {
          _id: {
            status: '$status',
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { '_id.month': 1 },
      },
      {
        $group: {
          _id: '$_id.status',
          monthlyCounts: {
            $push: {
              month: '$_id.month',
              count: '$count',
            },
          },
        },
      },
    ]);

    // Month names to map month number to actual month name
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    // Format the response to include all months for each status
    const formattedStats = ['completed', 'failed'].map((status) => {
      const monthlyCounts = statistics.find((stat) => stat._id === status)?.monthlyCounts || [];
      const monthlyData = Array.from({ length: 12 }, (_, i) => {
        const month = i + 1;
        const existing = monthlyCounts.find((count) => count.month === month);
        return {
          month: monthNames[month - 1], // Mapping month number to month name
          count: existing ? existing.count : 0,
        };
      });

      return {
        status,
        monthlyData,
      };
    });

    return res.status(200).json({
      message: 'Booking statistics retrieved successfully',
      statistics: formattedStats,
    });
  } catch (err) {
    console.error('Error fetching booking statistics:', err);
    return res.status(500).json({ message: 'Error fetching booking statistics' });
  }
};



export const getBookingsByDate = async (req, res) => {
  try {
    const { date } = req.body;

    const selectedDate = date ? new Date(date) : new Date();

    // Set time range for the entire selected day
    const startOfDay = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate()
    );

    const endOfDay = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      23,
      59,
      59,
      999
    );

    const bookings = await Booking.find({
      createdAt: {
        $gte: startOfDay,
        $lte: endOfDay,
      },
    })
      .populate('userId', 'name email')
      .populate('carId');

    const formattedBookings = bookings.map((booking) => {
      const rentalStart = new Date(booking.rentalStartDate);
      const rentalEnd = new Date(booking.rentalEndDate);

      const formatTime12Hour = (date) => {
        const options = { hour: 'numeric', minute: '2-digit', hour12: true };
        return date.toLocaleTimeString('en-US', options);
      };

      return {
        _id: booking._id,
        userId: booking.userId,
        carId: booking.carId._id,
        rentalStartDate: rentalStart.toLocaleDateString('en-US'),
        rentalEndDate: rentalEnd.toLocaleDateString('en-US'),
        from: formatTime12Hour(rentalStart),
        to: formatTime12Hour(rentalEnd),
        totalPrice: booking.amount,
        total: booking.total,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        otp: booking.otp,
        pickupLocation: booking.carId.location || null,
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt,
        car: {
          _id: booking.carId._id,
          carName: booking.carId.carName,
          model: booking.carId.model,
          pricePerHour: booking.carId.pricePerHour,
          location: booking.carId.location,
          carImage: booking.carId.carImage,
        },
      };
    });

    return res.status(200).json({
      message: `Bookings for ${startOfDay.toDateString()} retrieved successfully`,
      bookings: formattedBookings,
    });
  } catch (err) {
    console.error('Error fetching bookings:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};



// // Helper function to generate 4-digit OTP
// const generateReturnOTP = () => {
//   return Math.floor(1000 + Math.random() * 9000).toString(); // random 4 digit string
// };

export const sendReturnOTP = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const {
      name,
      email,
      mobile,
      alternativeMobile,
      returnTime,
      returnDate,
      delayTime,
      delayDay,
    } = req.body;

    const booking = await Booking.findById(bookingId)
      .populate('userId', 'name email mobile documents')
      .populate('carId');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Note: Only saving data, not generating OTP
    booking.returnDetails.push({
      name,
      email,
      mobile,
      alternativeMobile,
      returnTime,
      returnDate,
      delayTime,
      delayDay,
    });

    await booking.save();

    const formattedDelayTime = delayTime
      ? `${delayTime} ${delayTime == 1 ? 'hour' : 'hours'}`
      : '0 hours';

    const formattedDelayDay = delayDay
      ? `${delayDay} ${delayDay == 1 ? 'day' : 'days'}`
      : '0 days';

    return res.status(200).json({
      message: 'Return details submitted successfully',
      delay: {
        time: formattedDelayTime,
        day: formattedDelayDay,
      }
    });

  } catch (err) {
    console.error('Error in sendReturnOTP:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};




export const verifyReturnOTP = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { returnOTP } = req.body;

    if (!returnOTP) {
      return res.status(400).json({ message: 'Return OTP is required' });
    }

    // Find booking without populate first
    const booking = await Booking.findById(bookingId);
    
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.status.toLowerCase() !== 'active') {
      return res.status(400).json({ message: 'Booking is not active or already completed' });
    }

    if (booking.returnOTP !== returnOTP) {
      return res.status(400).json({ message: 'Invalid return OTP' });
    }

    // Find the car separately
    const car = await Car.findById(booking.carId);
    
    if (!car) {
      return res.status(404).json({ message: 'Car not found' });
    }

    // Format dates
    const formattedStartDate = moment(booking.rentalStartDate).format("DD MMM YYYY");
    const formattedEndDate = moment(booking.rentalEndDate).format("DD MMM YYYY");
    
    const messageToRemove = `📅 Booked from ${formattedStartDate} (${booking.from}) to ${formattedEndDate} (${booking.to})`;

    console.log('Searching for message:', messageToRemove);
    console.log('Current bookedStatus:', car.bookedStatus);

    // More flexible removal - check for partial match
    if (Array.isArray(car.bookedStatus)) {
      const originalLength = car.bookedStatus.length;
      
      car.bookedStatus = car.bookedStatus.filter(msg => {
        const cleanMsg = msg.trim();
        const cleanToRemove = messageToRemove.trim();
        
        // Check if message contains the booking details (partial match)
        const hasStartDate = cleanMsg.includes(formattedStartDate);
        const hasEndDate = cleanMsg.includes(formattedEndDate);
        const hasFromTime = cleanMsg.includes(booking.from);
        const hasToTime = cleanMsg.includes(booking.to);
        
        // If all key components match, remove it
        if (hasStartDate && hasEndDate && hasFromTime && hasToTime) {
          return false; // Remove this message
        }
        return true; // Keep this message
      });
      
      console.log(`Removed ${originalLength - car.bookedStatus.length} message(s)`);
      console.log('Updated bookedStatus:', car.bookedStatus);
    }

    // Update car status
    car.runningStatus = "Available";
    await car.save();

    // Update booking
    booking.status = 'completed';
    booking.returnOTP = null;
    
    // Populate user and car details before generating the PDF
    const populatedBooking = await Booking.findById(bookingId)
      .populate('userId', 'name email mobile documents')  // Populate user details here
      .populate('carId', 'carName');  // Populate car details here

    // Generate PDF using populated data
    const pdfUrl = await generateFinalBookingPDF(populatedBooking);  // Pass populatedBooking here
    booking.finalBookingPDF = pdfUrl;
    
    await booking.save();

    // Send the populated booking details in response
    return res.status(200).json({
      message: 'Return OTP verified, booking completed successfully',
      finalBookingPDF: pdfUrl,
      booking: populatedBooking,  // Send the populated booking object
    });

  } catch (err) {
    console.error('Error verifying return OTP:', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
};



async function generateFinalBookingPDF(booking) {
  try {
    // Path to your EJS template
    const templatePath = path.join(__dirname, '../views/finalBookingSummary.ejs');

    // Render the EJS template to HTML
    const html = await ejs.renderFile(templatePath, {
      user: booking.userId,
      booking: {
        ...booking._doc,
        car: booking.carId,
      },
    });

    // Launch Puppeteer
    const browser = await puppeteer.launch({
      headless: 'new',
      timeout: 60000,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();

    // ✅ Allow all images to load
    // If you want, you can still block fonts/stylesheets to make it faster
    // await page.setRequestInterception(true);
    // page.on('request', (request) => {
    //   if (request.resourceType() === 'stylesheet' || request.resourceType() === 'font') {
    //     request.abort();
    //   } else {
    //     request.continue();
    //   }
    // });

    // Set the HTML content
    await page.setContent(html, { waitUntil: 'networkidle0' }); // wait until all network requests finish

    // PDF output
    const fileName = `final_booking_${booking._id}.pdf`;
    const outputPath = path.join(__dirname, '../uploads/finalbookingPdf', fileName);

    await page.pdf({
      path: outputPath,
      format: 'A4',
      printBackground: true, // ✅ ensures background colors/images show
      margin: { top: '15px', bottom: '15px', left: '15px', right: '15px' },
    });

    await browser.close();

    return `/uploads/finalbookingPdf/${fileName}`;
  } catch (err) {
    console.error('Error generating booking PDF:', err);
    throw err;
  }
}

export const uploadDepositeProof = async (req, res) => {
  try {
    const { bookingId } = req.params;

    if (!bookingId) {
      return res.status(400).json({ message: 'Booking ID is required' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const hasFront = req.files?.depositeFront;
    const hasBack = req.files?.depositeBack;

    if (!hasFront && !hasBack) {
      return res.status(400).json({ message: 'Please upload at least one deposit proof image (front or back).' });
    }

    const filesToUpload = [];

    if (hasFront) {
      const frontFiles = Array.isArray(hasFront) ? hasFront : [hasFront];
      filesToUpload.push(...frontFiles.map(file => ({ file, label: 'depositeFront' })));
    }

    if (hasBack) {
      const backFiles = Array.isArray(hasBack) ? hasBack : [hasBack];
      filesToUpload.push(...backFiles.map(file => ({ file, label: 'depositeBack' })));
    }

    const uploadedProofs = await Promise.all(
      filesToUpload.map(({ file, label }) =>
        cloudinary.uploader.upload(file.tempFilePath, {
          folder: 'deposits',
        }).then(uploadRes => ({
          url: uploadRes.secure_url,
          uploadedAt: new Date(),
          label,
        }))
      )
    );

    // Initialize array if empty
    if (!Array.isArray(booking.depositeProof)) {
      booking.depositeProof = [];
    }

    // Update existing proofs by replacing same label if present
    for (const newProof of uploadedProofs) {
      const existingIndex = booking.depositeProof.findIndex(p => p.label === newProof.label);
      if (existingIndex !== -1) {
        booking.depositeProof[existingIndex] = newProof;
      } else {
        booking.depositeProof.push(newProof);
      }
    }

    await booking.save();

    return res.status(200).json({
      message: 'Deposit proof uploaded/updated successfully',
      depositeProof: booking.depositeProof,
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: 'Error uploading deposit proof',
      error: err.message,
    });
  }
};


export const uploadCarImagesBeforePickup = async (req, res) => {
  try {
    const { bookingId } = req.params;

    if (!bookingId) {
      return res.status(400).json({ message: 'Booking ID is required' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const carImages = req.files?.carImages;

    if (!carImages) {
      return res.status(400).json({ message: 'No car images provided' });
    }

    const imagesArray = Array.isArray(carImages) ? carImages : [carImages];

    // Upload all images
    const uploadedImages = await Promise.all(
      imagesArray.map((img, index) =>
        cloudinary.uploader.upload(img.tempFilePath, {
          folder: 'car-pickup-images',
        }).then(uploadRes => ({
          url: uploadRes.secure_url,
          uploadedAt: new Date(),
          label: `image_${index + 1}`, // optional: label per image
        }))
      )
    );

    // Initialize array if needed
    if (!Array.isArray(booking.carImagesBeforePickup)) {
      booking.carImagesBeforePickup = [];
    }

    // Optional: Replace all images every time (you can change this behavior)
    booking.carImagesBeforePickup = uploadedImages;

    await booking.save();

    return res.status(200).json({
      message: 'Car images uploaded/updated successfully before pickup',
      carImagesBeforePickup: booking.carImagesBeforePickup,
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: 'Error uploading car images',
      error: err.message,
    });
  }
};


export const uploadCarReturnImages = async (req, res) => {
  try {
    const { bookingId } = req.params;

    if (!bookingId) {
      return res.status(400).json({ message: 'bookingId is required' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if files are provided
    if (!req.files || !req.files.carReturnImages) {
      return res.status(400).json({ message: 'No car return images provided' });
    }

    const images = Array.isArray(req.files.carReturnImages)
      ? req.files.carReturnImages
      : [req.files.carReturnImages];

    // Upload images to Cloudinary
    const uploaded = await Promise.all(
      images.map((img) =>
        cloudinary.uploader.upload(img.tempFilePath, {
          folder: 'car-return-images',
        }).then(res => ({
          url: res.secure_url,
          uploadedAt: new Date()
        }))
      )
    );

    // Push uploaded image info to booking.carReturnImages
    booking.carReturnImages.push(...uploaded);

    // ❌ OTP generation removed
    // const returnOTP = generateReturnOTP();
    // booking.returnOTP = returnOTP;

    await booking.save();

    return res.status(200).json({
      message: 'Car return images uploaded successfully ✅',
      carReturnImages: booking.carReturnImages
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Error uploading return images ❌', error: err.message });
  }
}


const OCR_API_KEY = '2c4dc44f7e88957';
const OCR_API_URL = 'https://api.ocr.space/parse/imageurl';

// Helper to download file from URL locally
const downloadFile = (url, dest) =>
  new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (res) => {
      res.pipe(file);
      file.on("finish", () => file.close(() => resolve(dest)));
    }).on("error", (err) => {
      fs.unlink(dest, () => reject(err));
    });
  });

// OCR.Space API call
const ocrSpace = async (filePath) => {
  try {
    const form = new FormData();
    form.append("file", fs.createReadStream(filePath));
    form.append("language", "eng");
    form.append("isOverlayRequired", "false");

    const response = await axios.post(
      "https://api.ocr.space/parse/image",
      form,
      {
        headers: {
          ...form.getHeaders(),
          apikey: "2c4dc44f7e88957", // Use your OCR API key here
        },
        maxBodyLength: Infinity,
      }
    );

    if (response.data.IsErroredOnProcessing) {
      throw new Error(response.data.ErrorMessage || "OCR processing error");
    }

    return response.data.ParsedResults[0].ParsedText;
  } catch (error) {
    console.error("🛑 OCR.Space failed:", error.message);
    return null;
  }
};


export const uploadUserDocumentsByStaff = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId);
    if (!user)
      return res.status(404).json({ message: "User not found" });

    const hasAadhar = req.files?.aadharCard;
    const hasLicense = req.files?.drivingLicense;
    if (!hasAadhar && !hasLicense) {
      return res.status(400).json({
        message: "Please upload at least Aadhar card or Driving License.",
      });
    }

    const uploadedDocs = {};
    const userName = user.name?.toLowerCase().trim() || "";

    // ✅ helper for OCR validation
    const validateDocument = (text, regexPattern, docType) => {
      const regex = new RegExp(regexPattern);
      let status = "pending";
      let message = "";

      if (!text) {
        status = "pending";
        message = `${docType} could not be read by OCR.`;
      } else if (regex.test(text)) {
        if (text.toLowerCase().includes(userName)) {
          status = "verified";
          message = `${docType} verified successfully.`;
        } else {
          status = "rejected";
          message = `${docType} number format valid but name mismatch with user profile.`;
        }
      } else {
        status = "rejected";
        message = `${docType} format invalid or not detected.`;
      }

      return { status, message };
    };

    // Aadhaar upload
    if (hasAadhar) {
      const aadharUpload = await cloudinary.uploader.upload(
        hasAadhar.tempFilePath,
        { folder: "user_documents/aadhar" }
      );

      const tempPath = path.join(
        "./tmp",
        `aadhar_${Date.now()}${path.extname(aadharUpload.secure_url)}`
      );
      await downloadFile(aadharUpload.secure_url, tempPath);
      const text = await ocrSpace(tempPath);
      fs.unlink(tempPath, () => {});

      const aadharRegex = "\\b\\d{4}\\s?\\d{4}\\s?\\d{4}\\b";
      const { status, message } = validateDocument(text, aadharRegex, "Aadhar");

      uploadedDocs.aadharCard = {
        url: aadharUpload.secure_url,
        uploadedAt: new Date(),
        status,
        message,
        extractedText: text || "",
        regexUsed: aadharRegex,
      };
    }

    // Driving License upload
    if (hasLicense) {
      const licenseUpload = await cloudinary.uploader.upload(
        hasLicense.tempFilePath,
        { folder: "user_documents/license" }
      );

      const tempPath = path.join(
        "./tmp",
        `license_${Date.now()}${path.extname(licenseUpload.secure_url)}`
      );
      await downloadFile(licenseUpload.secure_url, tempPath);
      const text = await ocrSpace(tempPath);
      fs.unlink(tempPath, () => {});

      const dlRegex = "([A-Z]{2}[- ]?\\d{2}[- ]?\\d{11}|\\b\\d{16}\\b)";
      const { status, message } = validateDocument(text, dlRegex, "Driving License");

      uploadedDocs.drivingLicense = {
        url: licenseUpload.secure_url,
        uploadedAt: new Date(),
        status,
        message,
        extractedText: text || "",
        regexUsed: dlRegex,
      };
    }

    // ✅ Only set existing keys to prevent Mongoose casting error
    user.documents = {
      ...user.documents,
      ...(uploadedDocs.aadharCard && { aadharCard: uploadedDocs.aadharCard }),
      ...(uploadedDocs.drivingLicense && { drivingLicense: uploadedDocs.drivingLicense }),
    };

    await user.save();

    return res.status(200).json({
      message: "Documents uploaded and processed successfully by staff ✅",
      documents: user.documents,
    });

  } catch (error) {
    console.error("🛑 Upload error:", error);
    return res.status(500).json({
      message: "Error uploading or verifying documents ❌",
      error: error.message,
    });
  }
};



export const updateUserDocumentsByStaff = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const hasAadhar = req.files?.aadharCard;
    const hasLicense = req.files?.drivingLicense;

    if (!hasAadhar && !hasLicense) {
      return res.status(400).json({
        message: "Please upload at least one document to update.",
      });
    }

    const uploadedDocs = {};
    const userName = user.name?.toLowerCase().trim() || "";

    // 🔁 helper for OCR validation (same logic)
    const validateDocument = (text, regexPattern, docType) => {
      const regex = new RegExp(regexPattern);
      let status = "pending";
      let message = "";

      if (!text) {
        message = `${docType} could not be read by OCR.`;
      } else if (regex.test(text)) {
        if (text.toLowerCase().includes(userName)) {
          status = "verified";
          message = `${docType} verified successfully.`;
        } else {
          status = "rejected";
          message = `${docType} number valid but name mismatch.`;
        }
      } else {
        status = "rejected";
        message = `${docType} format invalid or not detected.`;
      }

      return { status, message };
    };

    // 🔄 Update Aadhaar
    if (hasAadhar) {
      const upload = await cloudinary.uploader.upload(
        hasAadhar.tempFilePath,
        { folder: "user_documents/aadhar" }
      );

      const tempPath = path.join(
        "./tmp",
        `aadhar_update_${Date.now()}${path.extname(upload.secure_url)}`
      );

      await downloadFile(upload.secure_url, tempPath);
      const text = await ocrSpace(tempPath);
      fs.unlink(tempPath, () => {});

      const regex = "\\b\\d{4}\\s?\\d{4}\\s?\\d{4}\\b";
      const { status, message } = validateDocument(text, regex, "Aadhar");

      uploadedDocs.aadharCard = {
        url: upload.secure_url,
        uploadedAt: new Date(),
        status,
        message,
        extractedText: text || "",
        regexUsed: regex,
        updatedBy: "staff",
      };
    }

    // 🔄 Update Driving License
    if (hasLicense) {
      const upload = await cloudinary.uploader.upload(
        hasLicense.tempFilePath,
        { folder: "user_documents/license" }
      );

      const tempPath = path.join(
        "./tmp",
        `license_update_${Date.now()}${path.extname(upload.secure_url)}`
      );

      await downloadFile(upload.secure_url, tempPath);
      const text = await ocrSpace(tempPath);
      fs.unlink(tempPath, () => {});

      const regex = "([A-Z]{2}[- ]?\\d{2}[- ]?\\d{11}|\\b\\d{16}\\b)";
      const { status, message } = validateDocument(text, regex, "Driving License");

      uploadedDocs.drivingLicense = {
        url: upload.secure_url,
        uploadedAt: new Date(),
        status,
        message,
        extractedText: text || "",
        regexUsed: regex,
        updatedBy: "staff",
      };
    }

    // ✅ Safe merge (overwrite only updated docs)
    user.documents = {
      ...user.documents,
      ...(uploadedDocs.aadharCard && { aadharCard: uploadedDocs.aadharCard }),
      ...(uploadedDocs.drivingLicense && {
        drivingLicense: uploadedDocs.drivingLicense,
      }),
    };

    await user.save();

    return res.status(200).json({
      message: "Documents updated successfully by staff 🔁",
      documents: user.documents,
    });

  } catch (error) {
    console.error("🛑 Update error:", error);
    return res.status(500).json({
      message: "Error updating documents ❌",
      error: error.message,
    });
  }
};


export const uploadDelayedPaymentProof = async (req, res) => {
  try {
    const { bookingId } = req.params;

    if (!bookingId) {
      return res.status(400).json({ message: 'Booking ID is required' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (!req.files || !req.files.paymentScreenshot) {
      return res.status(400).json({ message: 'Payment screenshot is required' });
    }

    const screenshotFile = req.files.paymentScreenshot;

    // Upload to Cloudinary
    const result = await cloudinary.uploader.upload(
      screenshotFile.tempFilePath,
      { folder: 'payment-delays' }
    );

    booking.delayedPaymentProof = {
      url: result.secure_url,
      uploadedAt: new Date()
    };

    await booking.save();

    return res.status(200).json({
      message: 'Delayed payment proof uploaded successfully',
      delayedPaymentProof: booking.delayedPaymentProof,
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: 'Error uploading delayed payment proof',
      error: error.message,
    });
  }
};



export const uploadCustomerTookCarDetails = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { name, mobile } = req.body;

    if (!bookingId) {
      return res.status(400).json({ message: 'Booking ID is required' });
    }

    if (!name || !mobile) {
      return res.status(400).json({ message: 'Name and mobile are required' });
    }

    if (!req.files || !req.files.customerImage) {
      return res.status(400).json({ message: 'Customer image is required' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const imageFile = req.files.customerImage;

    // Upload image to Cloudinary
    const result = await cloudinary.uploader.upload(
      imageFile.tempFilePath,
      { folder: 'customer-took-car' }
    );

    // Add data to booking
    booking.customerTookCar = {
      name,
      mobile,
      image: result.secure_url,
      uploadedAt: new Date(),
    };

    await booking.save();

    return res.status(200).json({
      message: 'Customer took car details uploaded successfully',
      customerTookCar: booking.customerTookCar,
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: 'Error uploading customer took car details',
      error: error.message,
    });
  }
};



export const updateStaffPaymentStatus = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { staffPaymentStatus } = req.body;

    // 1️⃣ Validate input
    if (!bookingId || !staffPaymentStatus) {
      return res.status(400).json({ message: "bookingId and staffPaymentStatus are required" });
    }

    if (!['pending', 'paid'].includes(staffPaymentStatus)) {
      return res.status(400).json({ message: "staffPaymentStatus must be either 'pending' or 'paid'" });
    }

    // 2️⃣ Fetch the booking
    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    // 3️⃣ Check if there is a car replacement history
    if (!booking.carReplacementHistory || booking.carReplacementHistory.length === 0) {
      return res.status(400).json({ message: "No car replacement found for this booking" });
    }

    // 4️⃣ Find the most recent car replacement (or specify which one if needed)
    const replacementToUpdate = booking.carReplacementHistory[booking.carReplacementHistory.length - 1]; // Example: Get the latest replacement

    // If you need to update a specific replacement, you can find it by some criteria (e.g., by oldCarId, replacedAt, etc.)

    // 5️⃣ Update the staff payment status for the selected replacement
    replacementToUpdate.staffPaymentStatus = staffPaymentStatus;

    // 6️⃣ Save the updated booking
    await booking.save();

    // 7️⃣ Return success response
    return res.status(200).json({
      message: `Staff payment status updated to '${staffPaymentStatus}' successfully`,
      booking,
    });

  } catch (err) {
    console.error("Error updating staff payment status:", err);
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};



export const removeCarImagesFromCompletedBookings = async (req, res) => {
  try {
    // Find bookings where status is 'completed'
    const bookings = await Booking.find({ status: 'completed' });

    // If no completed bookings are found
    if (bookings.length === 0) {
      return res.status(404).json({
        message: 'No completed bookings found',
      });
    }

    // Initialize arrays to log deleted booking info and cloudinary deletions
    const deletedBookings = [];
    const cloudinaryDeletions = [];

    // Loop through the bookings and remove the carImagesBeforePickup and carReturnImages fields
    const updatePromises = bookings.map(async (booking) => {
      // Log booking info before deletion (for reference)
      deletedBookings.push({
        bookingId: booking._id,
        carId: booking.carId._id,
        carName: booking.carId.carName,
        userId: booking.userId._id,
      });

      let deletedImagesForBooking = {
        bookingId: booking._id,
        deletedImages: [],
      };

      // Remove images from Cloudinary for carImagesBeforePickup
      if (booking.carImagesBeforePickup && booking.carImagesBeforePickup.length > 0) {
        console.log(`🗑 Deleting carImagesBeforePickup for booking ${booking._id}`);
        
        for (const image of booking.carImagesBeforePickup) {
          const publicId = image.url.split('/').pop().split('.')[0];  // Extract the public ID from URL
          try {
            // Delete image from Cloudinary
            await cloudinary.uploader.destroy(publicId);
            console.log(`🗑 Cloudinary image deleted: ${image.url}`);
            deletedImagesForBooking.deletedImages.push({
              imageUrl: image.url,
              cloudinaryStatus: 'deleted',
            });
          } catch (err) {
            console.error(`❌ Error deleting image from Cloudinary: ${image.url}`);
            deletedImagesForBooking.deletedImages.push({
              imageUrl: image.url,
              cloudinaryStatus: 'failed',
            });
          }
        }
        
        // Remove carImagesBeforePickup from the booking
        booking.carImagesBeforePickup = [];
      }

      // Remove images from Cloudinary for carReturnImages
      if (booking.carReturnImages && booking.carReturnImages.length > 0) {
        console.log(`🗑 Deleting carReturnImages for booking ${booking._id}`);
        
        for (const image of booking.carReturnImages) {
          const publicId = image.url.split('/').pop().split('.')[0];  // Extract the public ID from URL
          try {
            // Delete image from Cloudinary
            await cloudinary.uploader.destroy(publicId);
            console.log(`🗑 Cloudinary image deleted: ${image.url}`);
            deletedImagesForBooking.deletedImages.push({
              imageUrl: image.url,
              cloudinaryStatus: 'deleted',
            });
          } catch (err) {
            console.error(`❌ Error deleting image from Cloudinary: ${image.url}`);
            deletedImagesForBooking.deletedImages.push({
              imageUrl: image.url,
              cloudinaryStatus: 'failed',
            });
          }
        }
        
        // Remove carReturnImages from the booking
        booking.carReturnImages = [];
      }

      // Save the updated booking and return the promise
      return booking.save().then(() => {
        cloudinaryDeletions.push(deletedImagesForBooking);
      });
    });

    // Wait for all updates to finish
    await Promise.all(updatePromises);

    // Prepare Cloudinary deletion status for success message
    let cloudinarySuccessMessage = 'Car images removed from completed bookings successfully.\n\nCloudinary Deletion Status:\n';
    
    cloudinaryDeletions.forEach(deletion => {
      cloudinarySuccessMessage += `Booking ${deletion.bookingId}:\n`;
      deletion.deletedImages.forEach(image => {
        cloudinarySuccessMessage += `  - Image URL: ${image.imageUrl}, Status: ${image.cloudinaryStatus}\n`;
      });
    });

    // Log each deleted booking and Cloudinary image removal
    deletedBookings.forEach((deletedBooking) => {
      console.log(`Removed images from Booking ID: ${deletedBooking.bookingId}`);
      console.log(`Car ID: ${deletedBooking.carId} - Car Name: ${deletedBooking.carName}`);
      console.log(`User ID: ${deletedBooking.userId}`);
    });

    // Send a fast response with Cloudinary deletion status
    return res.status(200).json({
      message: cloudinarySuccessMessage,
      deletedBookingsCount: deletedBookings.length,
      cloudinaryDeletions: cloudinaryDeletions,
    });

  } catch (err) {
    console.error('Error removing car images from completed bookings:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};



export const getcommonUserBookings = async (req, res) => {
  try {
    // =========================
    // 1️⃣ CAR WASH BOOKINGS
    // =========================
    const carWashBookings = await CarWashBooking.find()
      .populate("userId", "name email mobile")
      .lean();

    const formattedCarWashBookings = carWashBookings.map(b => ({
      bookingType: "Car Wash",
      bookingId: b._id,
      userId: b.userId || null, // ✅ FIXED
      carWashName: b.carWash?.name || "",
      carWashImage: b.carWash?.image || "",
      location: b.location,
      bookingDate: b.bookingDate,
      modeOfService: b.modeOfService,
      total: b.total,
      advancePaid: b.advancePaid,
      paymentStatus: b.paymentStatus,
      bookingStatus: b.bookingStatus || "confirmed",
      pickupDate: b.pickupDate || null,
      pickupTime: b.pickupTime || null
    }));

    // =========================
    // 2️⃣ CAR RENTAL BOOKINGS
    // =========================
    const commonBookings = await CommonBooking.find()
      .populate("userId", "name email mobile")
      .lean();

    const formattedCommonBookings = commonBookings.map(b => ({
      bookingType: "Car Rental",
      bookingId: b._id,
      userId: b.userId || null, // ✅ FIXED
      categoryName: b.carRentalCategoryName || "",
      categoryImage: b.carRentalCategoryImage || "",
      vehicleType: b.vehicleType,
      startDate: b.startDate,
      endDate: b.endDate,
      advancePaid: b.advancePaid,
      transactionId: b.transactionId || null,
      paymentStatus: b.paymentStatus,
      bookingStatus: b.bookingStatus || "confirmed"
    }));

    // =========================
    // 3️⃣ CAR DECOR BOOKINGS
    // =========================
    const carDecorBookings = await CarDecorBooking.find()
      .populate("userId", "name email mobile")
      .lean();

    const formattedCarDecorBookings = carDecorBookings.map(b => ({
      bookingType: "Car Decor",
      bookingId: b._id,
      userId: b.userId || null, // ✅ FIXED
      productName: b.cardecorProduct?.name || "",
      productImage: b.cardecorProduct?.image || "",
      location: b.location,
      bookingDate: b.bookingDate,
      advancePaid: b.advancePaid,
      transactionId: b.transactionId || null,
      paymentStatus: b.paymentStatus,
      bookingStatus: b.bookingStatus || "confirmed",
      type: b.type || "carDecor"
    }));

    // =========================
    // 4️⃣ CAR SERVICE BOOKINGS
    // =========================
    const serviceBookings = await ServiceBooking.find()
      .populate("userId", "name email mobile")
      .sort({ createdAt: -1 })
      .lean();

    for (let booking of serviceBookings) {
      if (booking.carServiceId) {
        const service = await ServiceName.findById(booking.carServiceId).lean();
        booking.carServiceId = {
          _id: booking.carServiceId,
          serviceName: service?.serviceName || null,
          image: service?.image?.url || null
        };
      } else {
        booking.carServiceId = {
          _id: null,
          serviceName: null,
          image: null
        };
      }

      booking.bookingType = "Car Service";
      // userId already correct here ✅
    }

    // =========================
    // 🔗 MERGE ALL BOOKINGS
    // =========================
    const allBookings = [
      ...formattedCarWashBookings,
      ...formattedCommonBookings,
      ...formattedCarDecorBookings,
      ...serviceBookings
    ];

    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      bookings: allBookings
    });

  } catch (error) {
    console.error("Error fetching bookings:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};
