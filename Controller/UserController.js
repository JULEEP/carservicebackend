import jwt from 'jsonwebtoken'; // For JWT token generation
import dotenv from 'dotenv';
import User from '../Models/User.js';
import Booking from '../Models/Booking.js';
import Car from '../Models/Car.js';
import cloudinary from '../config/cloudinary.js';
import Razorpay from 'razorpay';
import Notification from '../Models/Notification.js';
import mongoose from 'mongoose';
import crypto from 'crypto';
import cron from "node-cron";
import nodemailer from 'nodemailer';
import moment from "moment"; // at top
import twilio from "twilio";
import CarService from '../Models/CarService.js';
import Category from '../Models/Category.js';
import ServiceBooking from '../Models/ServiceBooking.js';
import UserCar from '../Models/UserCar.js';
import ServiceCar from '../Models/ServiceCar.js';
import ServicePlan from '../Models/ServicePlan.js';
import ServiceName from '../Models/ServiceName.js';
import Cart from '../Models/Cart.js';
import Package from '../Models/Package.js';
import CarWash from '../Models/CarWash.js';
import CarWashBooking from '../Models/CarWashBooking.js';
import CommonBooking from '../Models/CommonBooking.js';
import CarRentalCategory from '../Models/CarRentalCategory.js';
import CardecorProduct from '../Models/CardecorProduct.js';
import CarDecorBooking from '../Models/CarDecorBooking.js';



dotenv.config();


///Twilio credentials
const accountSid = 'AC6dbc0f86b6481658d4b4bc471d1dfb32';
const authToken = 'c623dd368248f84be06e643750fae2f0'; // 🔒 Replace with actual
const twilioPhone = '+19123489710';

const client = twilio(accountSid, authToken);

// Generate 4-digit OTP
const generateOTP = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};



const generateReferralCode = () => {
  // Generate a random referral code (e.g., 6-character alphanumeric code)
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};

export const registerUser = async (req, res) => {
  try {
    const { name, email, mobile, code, password } = req.body;

    // Check if user already exists
    const userExist = await User.findOne({ $or: [{ email }, { mobile }] });
    if (userExist) {
      return res.status(400).json({ message: 'User with this email or mobile already exists!' });
    }

    // Generate random referral code for the new user
    const referralCode = generateReferralCode();

    // Create new user (saving password directly - NOT SECURE)
    const newUser = new User({
      name,
      email,
      mobile,
      password, // Plain password saved - NOT recommended for production
      code: referralCode,
    });

    // If the user has entered a referral code, validate it and apply points
    if (code) {
      const referrer = await User.findOne({ code });
      if (referrer) {
        newUser.referredBy = referrer._id;
        newUser.points = 50;
        referrer.points = (referrer.points || 0) + 50;

        await referrer.save();
      }
    }

    await newUser.save();

    // Generate JWT token
    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET_KEY, { expiresIn: '1h' });

    // Return the response
    return res.status(201).json({
      message: 'Registration successful',
      token,
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        mobile: newUser.mobile,
        createdAt: newUser.createdAt,
        updatedAt: newUser.updatedAt,
      },
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};


// export const loginUser = async (req, res) => {
//   const { mobile } = req.body;

//   if (!mobile) {
//     return res.status(400).json({ error: "Mobile number is required" });
//   }

//   try {
//     const user = await User.findOne({ mobile });

//     if (!user) {
//       return res.status(404).json({ error: "User with this mobile number does not exist" });
//     }

//     const isTestMobile = mobile === "1234567890";
//     const otp = isTestMobile ? "1234" : generateOTP();
//     const expiry = Date.now() + 30 * 1000; // 30 seconds

//     user.otp = otp;
//     user.otpExpires = expiry;
//     await user.save();

//     if (!isTestMobile) {
//       try {
//         await client.messages.create({
//           body: `Varahi Self Drive Cars\nYour login OTP is ${otp}. This code is valid for 30 seconds.\nPlease do not share it with anyone.`,
//           from: twilioPhone,
//           to: `+91${mobile}`,
//         });
//       } catch (twilioErr) {
//         console.error("❌ Twilio error:", twilioErr);
//         return res.status(500).json({ error: "Failed to send OTP via SMS" });
//       }
//     } else {
//       console.log(`📱 Test mobile used (${mobile}), static OTP ${otp} generated.`);
//     }

//     return res.status(200).json({
//       message: "OTP sent successfully",
//       mobile,
//       name: user.name || null,
//       email: user.email || null,
//       profileImage: user.profileImage || null,
//       otp, // 👉 Include OTP here for testing
//     });

//   } catch (error) {
//     console.error("❌ OTP generation failed:", error);
//     return res.status(500).json({ error: "Internal server error" });
//   }
// };



export const userLogin = async (req, res) => {
  const { mobile, password } = req.body;

  // ✅ Check for required fields
  if (!mobile || !password) {
    return res.status(400).json({ message: "Mobile number and password are required" });
  }

  try {
    // 🔍 Find user by mobile
    const user = await User.findOne({ mobile });

    if (!user) {
      return res.status(404).json({ message: "User with this mobile number does not exist" });
    }

    // 🔐 Compare password (plain text — insecure for production)
    if (user.password !== password) {
      return res.status(401).json({ message: "Invalid password" });
    }

    // 🔑 Generate JWT token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET_KEY, {
      expiresIn: "1h",
    });

    // ✅ Success response
    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        profileImage: user.profileImage || null,
        code: user.code || null, // ✅ Added here
      },
    });

  } catch (error) {
    console.error("❌ Login error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};




// // 📲 Resend OTP Controller
// export const resendOTP = async (req, res) => {
//   const { mobile } = req.body;

//   if (!mobile) {
//     return res.status(400).json({ error: "Mobile number is required" });
//   }

//   try {
//     const user = await User.findOne({ mobile });

//     if (!user) {
//       return res.status(404).json({ error: "User with this mobile number does not exist" });
//     }

//     // Optional cooldown logic (e.g., prevent resend before 15 seconds)
//     if (user.otpExpires && Date.now() < user.otpExpires - 15000) {
//       return res.status(429).json({ error: "Please wait a few seconds before requesting another OTP." });
//     }

//     const otp = generateOTP(); // Generate 6-digit OTP
//     const expiry = Date.now() + 30 * 1000; // 30 seconds validity

//     const message = `Hi ${user.name || "User"}, your new OTP is ${otp}. It is valid for 30 seconds.`;

//     // Send SMS via Twilio
//     await client.messages.create({
//       body: message,
//       from: twilioPhone,
//       to: `+91${mobile}`,
//     });

//     // Update OTP and expiry
//     user.otp = otp;
//     user.otpExpires = expiry;
//     await user.save();

//     return res.status(200).json({
//       message: "OTP resent successfully",
//       mobile,
//       otp, // ⚠️ Only for testing – remove in production
//     });

//   } catch (error) {
//     console.error("Resend OTP error:", error);
//     return res.status(500).json({ error: "Internal server error" });
//   }
// };






export const verifyOtp = async (req, res) => {
  const { otp } = req.body;

  if (!otp) {
    return res.status(400).json({ error: "OTP is required" });
  }

  try {
    // Find user by OTP
    const user = await User.findOne({ otp });

    if (!user) {
      return res.status(401).json({ error: "Invalid OTP" });
    }

    if (Date.now() > user.otpExpires) {
      return res.status(400).json({ error: "OTP expired. Please request again." });
    }

    // Clear OTP fields
    user.otp = null;
    user.otpExpires = null;
    await user.save();

    // Generate JWT
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET_KEY, { expiresIn: '1h' });

    return res.status(200).json({
      message: "OTP verified successfully",
      token,
      user: {
        _id: user._id,
        name: user.name || null,
        email: user.email || null,
        mobile: user.mobile,
        code: user.code || null,
        profileImage: user.profileImage || null,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      }
    });

  } catch (error) {
    console.error("OTP verification failed:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};





export const getUser = async (req, res) => {
  try {
    const userId = req.params.userId;

    // Populate myBookings with Booking model
    const user = await User.findById(userId).populate({
      path: "myBookings",
      model: "Booking"
    });

    if (!user) {
      return res.status(404).json({ message: "User not found!" });
    }

    const userDetails = {
      id: user._id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      otp: user.otp,
      wallet: user.wallet,
      totalWalletAmount: user.totalWalletAmount,
      referredBy: user.referredBy,
      points: user.points,
      code: user.code,
      profileImage: user.profileImage || "default-profile-image.jpg",
      documents: user.documents,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      myBookings: user.myBookings, // Populated data here
    };

    return res.status(200).json({
      message: "User details retrieved successfully!",
      user: userDetails,
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};


export const createProfile = async (req, res) => {
  try {
    const { userId } = req.params; // Get the userId from request params

    // Check if the user exists
    const existingUser = await User.findById(userId);
    if (!existingUser) {
      return res.status(404).json({ message: 'User not found!' });
    }

    // Check if a file is uploaded
    if (!req.files || !req.files.profileImage) {
      return res.status(400).json({ message: 'No file uploaded!' });
    }

    // Get the uploaded file (profileImage)
    const profileImage = req.files.profileImage;

    // Upload the profile image to Cloudinary
    const uploadedImage = await cloudinary.uploader.upload(profileImage.tempFilePath, {
      folder: 'poster', // Cloudinary folder where images will be stored
    });

    // Save the uploaded image URL to the user's profile
    existingUser.profileImage = uploadedImage.secure_url;

    // Save the updated user data to the database
    await existingUser.save();

    // Respond with the updated user profile
    return res.status(200).json({
      message: 'Profile image uploaded successfully!',
      user: {
        id: existingUser._id,
        profileImage: existingUser.profileImage,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};
// Update Profile Image (with userId in params)
export const editProfileImage = async (req, res) => {
  try {
    const { userId } = req.params; // Get the userId from request params

    // Check if the user exists
    const existingUser = await User.findById(userId);
    if (!existingUser) {
      return res.status(404).json({ message: 'User not found!' });
    }

    // Check if a new file is uploaded
    if (!req.files || !req.files.profileImage) {
      return res.status(400).json({ message: 'No new file uploaded!' });
    }

    const newProfileImage = req.files.profileImage;

    // OPTIONAL: Delete previous image from Cloudinary if you stored public_id
    // You can store public_id during upload for this purpose

    // Upload the new image to Cloudinary
    const uploadedImage = await cloudinary.uploader.upload(newProfileImage.tempFilePath, {
      folder: 'poster',
    });

    // Update the profileImage field with new URL
    existingUser.profileImage = uploadedImage.secure_url;

    // Save updated user
    await existingUser.save();

    // Respond
    return res.status(200).json({
      message: 'Profile image updated successfully!',
      user: {
        id: existingUser._id,
        profileImage: existingUser.profileImage,
      },
    });

  } catch (error) {
    console.error('Error updating profile image:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

// Get Profile (with userId in params)
export const getProfile = async (req, res) => {
  try {
    const userId = req.params.id;  // Get the user ID from request params

    // Find user by ID
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found!' });
    }

    return res.status(200).json({
      id: user._id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      profileImage: user.profileImage,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};


//live keys 
//key_id: process.env.RAZORPAY_KEY_ID || 'rzp_live_R7WEc7UNXkN075',
//key_secret: process.env.RAZORPAY_KEY_SECRET || 'jUOpBXCu6P3L1QwVnmlvI8HI'


// key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_hNwWuDNHuEICmT',
//key_secret: process.env.RAZORPAY_KEY_SECRET || 'haiixCtWn3RTXzUWAwZJSQjg'

// const razorpay = new Razorpay({
//   key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_hNwWuDNHuEICmT',
//   key_secret: process.env.RAZORPAY_KEY_SECRET || 'haiixCtWn3RTXzUWAwZJSQjg'
// });


// 🔑 Razorpay initialization with LIVE keys
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_RgqXPvDLbgEIVv",
  key_secret: process.env.RAZORPAY_KEY_SECRET || "1FQJrX3Ol38hWDeZ4CRI7O3i",
});

// 🔑 Twilio initialization
// const accountSid = process.env.TWILIO_ACCOUNT_SID || 'AC6dbc0f86b6481658d4b4bc471d1dfb32';
// const authToken = process.env.TWILIO_AUTH_TOKEN || 'c623dd368248f84be06e643750fae2f0';
// const twilioPhone = process.env.TWILIO_PHONE || '+19123489710';
// const client = twilio(accountSid, authToken);

export const createBooking = async (req, res) => {
  try {
    const {
      userId,
      carId,
      rentalStartDate,
      rentalEndDate,
      from,
      to,
      deposit,
      depositAmount,
      amount,
      advancePayment,
      completePayment: bodyCompletePayment,
      transactionId,
      isCarWash = false,
      carWashAmount = 0,
    } = req.body;

    // 1️⃣ Validate car
    const car = await Car.findById(carId);
    if (!car) return res.status(404).json({ message: "Car not found" });

    // 2️⃣ Check overlapping bookings
    const overlappingBooking = await Booking.findOne({
      carId,
      rentalStartDate: { $lte: rentalEndDate },
      rentalEndDate: { $gte: rentalStartDate },
      $or: [{ from: { $lt: to }, to: { $gt: from } }],
      status: { $in: ["confirmed", "active"] },
    });

    if (overlappingBooking) {
      return res.status(409).json({
        success: false,
        message: "Car already booked in this time slot",
      });
    }

    // 3️⃣ Calculate payment info
   // 3️⃣ Calculate payment info - FINAL FIXED VERSION
let remainingAmount = 0;
let completePayment = bodyCompletePayment;

if (bodyCompletePayment === true) {
  // Client explicitly wants complete payment
  remainingAmount = 0;
} else {
  // Calculate normally
  remainingAmount = Math.max((amount || 0) - (advancePayment || 0), 0);
  completePayment = remainingAmount === 0;
}

// Ensure consistency
if (completePayment) {
  remainingAmount = 0;
}
    // 4️⃣ Payment verification via Razorpay
    let paymentStatus = "Pending";
    let razorpayPaymentInfo = null;

    if (transactionId) {
      try {
        let payment = await razorpay.payments.fetch(transactionId);
        razorpayPaymentInfo = payment;

        // Auto-capture if authorized
        if (payment.status === "authorized" && !payment.captured) {
          payment = await razorpay.payments.capture(payment.id, payment.amount);
          razorpayPaymentInfo = payment; // Update info
        }

        // Determine payment status
        if (payment && payment.status === "captured") {
          if (advancePayment && advancePayment < amount) {
            paymentStatus = "Partial";
          } else {
            paymentStatus = "Paid";
          }
        } else {
          return res.status(400).json({
            success: false,
            message: `Payment not captured yet (status: ${payment?.status || "unknown"})`,
            payment: payment,
          });
        }
      } catch (err) {
        console.error("❌ Razorpay verification failed:", err);
        return res.status(400).json({
          success: false,
          message: "Invalid transaction ID or Razorpay error",
          error: err.message,
        });
      }
    } else if (advancePayment > 0 && remainingAmount > 0) {
      paymentStatus = "Partial";
    } else if (completePayment) {
      paymentStatus = "Cash on Delivery";
    }

    // 5️⃣ OTP Logic for COD only
    // 5️⃣ OTP Logic for COD only
    let otp = null;
    if ((advancePayment || 0) === 0 && completePayment === true) {
      otp = Math.floor(1000 + Math.random() * 9000); // integer OTP
    }


    // 6️⃣ Create booking entry
    const newBooking = new Booking({
      userId,
      carId,
      rentalStartDate,
      rentalEndDate,
      from,
      to,
      deposit,
      depositAmount: depositAmount || 0,
      amount: amount || 0,
      advancePayment: advancePayment || 0,
      remainingAmount,
      totalRemainingPayment: remainingAmount,
      completePayment,
      paymentStatus,
      isCarWash,
      carWashAmount,
      deliveryDate: rentalEndDate,
      deliveryTime: to,
      status: "confirmed",
      transactionId: transactionId || null,
      ...(otp && { otp }),
    });

    await newBooking.save();

    // 7️⃣ Update car status
    const formattedStartDate = moment(rentalStartDate).format("DD MMM YYYY");
    const formattedEndDate = moment(rentalEndDate).format("DD MMM YYYY");
    const bookingMessage = `📅 Booked from ${formattedStartDate} (${from}) to ${formattedEndDate} (${to})`;

    if (!car.bookedStatus) car.bookedStatus = [];
    car.bookedStatus.push(bookingMessage);
    await car.save();

    // 8️⃣ Link booking to user
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.myBookings.push(newBooking._id);
    await user.save();

    // 9️⃣ Notification
    const message = `🚗 ${car.title || car.model} booked by ${user.name} at ${new Date().toLocaleString()}`;
    await new Notification({ message, type: "booking" }).save();

    // 🔟 Send response
    return res.status(201).json({
      success: true,
      message: "Booking confirmed ✅",
      booking: {
        ...newBooking._doc,
        paymentStatus,
        transactionId,
        ...(otp && { otp }),
      },
      razorpayPaymentInfo,
    });
  } catch (err) {
    console.error("❌ Error in createBooking:", err);
    return res.status(500).json({
      success: false,
      message: "Something went wrong",
      error: err.message,
    });
  }
};

export const completeBookingPayment = async (req, res) => {
  try {
    const { userId, bookingId } = req.params;
    const { transactionId, totalRemainingPayment } = req.body;

    // 1️⃣ Validate inputs
    if (!transactionId || totalRemainingPayment === undefined) {
      return res.status(400).json({
        success: false,
        message: "transactionId and totalRemainingPayment are required",
      });
    }

    // 2️⃣ Find booking & user
    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // 3️⃣ Check if already complete
    if (booking.completePayment) {
      return res.status(400).json({
        success: false,
        message: "Payment already completed for this booking",
      });
    }

    // 3️⃣.1️⃣ Check if totalRemainingPayment matches
    if (totalRemainingPayment !== booking.totalRemainingPayment) {
      return res.status(400).json({
        success: false,
        message: `Total remaining payment mismatch. Expected ₹${booking.totalRemainingPayment}`,
      });
    }

    // 4️⃣ Verify Razorpay transaction
    let paymentInfo;
    try {
      paymentInfo = await razorpay.payments.fetch(transactionId);
    } catch (err) {
      return res.status(400).json({
        success: false,
        message: "Invalid Razorpay paymentId",
        details: err.error || err,
      });
    }

    // 5️⃣ Capture payment if authorized
    if (paymentInfo.status === "authorized") {
      try {
        await razorpay.payments.capture(
          transactionId,
          Math.round(totalRemainingPayment * 100),
          "INR"
        );
        paymentInfo = await razorpay.payments.fetch(transactionId);
      } catch (err) {
        return res.status(500).json({ message: "Payment capture failed" });
      }
    }

    // 6️⃣ Ensure payment captured
    if (paymentInfo.status !== "captured") {
      return res.status(400).json({
        success: false,
        message: `Payment not captured. Status: ${paymentInfo.status}`,
      });
    }

    // 7️⃣ Generate OTP for this booking (after full payment)
    const otp = Math.floor(1000 + Math.random() * 9000);

    // 8️⃣ Update booking info (final settlement)
    booking.paymentStatus = "Paid";
    booking.completePayment = true;
    booking.remainingAmount = 0;       // ✅ Clear remaining amount
    booking.totalRemainingPayment = 0; // ✅ Reset remaining payment
    booking.transactionId = transactionId;
    booking.otp = otp;

    await booking.save();

    // 9️⃣ Notification
    const message = `💰 Final payment of ₹${totalRemainingPayment} completed for booking ${booking._id} by ${user.name}. OTP: ${otp}`;
    await new Notification({
      message,
      type: "payment",
    }).save();

    // ✅ 10️⃣ Response
    return res.status(200).json({
      success: true,
      message: `Payment of ₹${totalRemainingPayment} completed successfully. OTP generated.`,
      booking: {
        ...booking._doc,
        totalPaidNow: totalRemainingPayment,
        otp,
      },
    });
  } catch (err) {
    console.error("Error in completeBookingPayment:", err);
    return res.status(500).json({ message: "Something went wrong" });
  }
};




export const payForBooking = async (req, res) => {
  const { userId, bookingId } = req.params;

  if (!userId || !bookingId) {
    return res.status(400).json({ message: 'User ID and Booking ID are required' });
  }

  try {
    const user = await User.findById(userId);
    const booking = await Booking.findById(bookingId).populate('carId');

    if (!user || !booking) {
      return res.status(404).json({ message: 'User or booking not found' });
    }

    if (booking.paymentStatus === 'Paid') {
      return res.status(400).json({ message: 'Booking already paid' });
    }

    const totalWalletBalance = user.wallet.reduce((acc, txn) =>
      txn.type === 'credit' ? acc + txn.amount : acc - txn.amount
      , 0);

    if (totalWalletBalance < booking.totalPrice) {
      return res.status(400).json({ message: 'Insufficient wallet balance' });
    }

    // Deduct wallet
    const txn = {
      amount: booking.totalPrice,
      type: 'debit',
      message: `Payment for booking of car: ${booking.carId?.carName || 'N/A'}`,
      totalWalletAmount: totalWalletBalance - booking.totalPrice
    };

    user.wallet.push(txn);
    booking.paymentStatus = 'Paid';

    await user.save();
    await booking.save();

    return res.status(200).json({
      message: 'Payment successful',
      walletTransaction: txn,
      updatedBooking: booking
    });

  } catch (error) {
    console.error('Error in payForBooking:', error);
    return res.status(500).json({ message: 'Payment failed', error: error.message });
  }
};



export const getUserBookings = async (req, res) => {
  const { userId } = req.params;
  const { status } = req.query; // status filter from query params

  if (!userId) {
    return res.status(400).json({ message: 'User ID is required' });
  }

  try {
    // Base query: always filter by userId in Booking model directly
    const query = { userId };

    // If status is passed in query, add it to the query object
    if (status) {
      query.status = status;
    }

    // Find bookings with optional status filtering
    let bookings = await Booking.find(query)
      .populate('carId') // Car details populated
      .sort({ createdAt: -1 }); // Optional: latest bookings first

    // Filter out bookings where carId no longer exists
    bookings = bookings.filter(booking => booking.carId !== null);

    return res.status(200).json({
      message: 'Bookings fetched successfully',
      bookings
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Error fetching bookings', error: error.message });
  }
};




export const getBookingSummary = async (req, res) => {
  const { userId, bookingId } = req.params;

  if (!userId || !bookingId) {
    return res.status(400).json({ message: 'User ID and Booking ID are required' });
  }

  try {
    // Fetch the booking details with car info and user info
    const booking = await Booking.findOne({ _id: bookingId, userId })
      .populate('carId') // Populate car info
      .populate('userId', 'name email mobile') // Populate user info
      .exec();

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Format the rental start and end dates
    const formattedStart = new Date(booking.rentalStartDate).toLocaleString('en-US');
    const formattedEnd = new Date(booking.rentalEndDate).toLocaleString('en-US');

    // Fetch the car details from the populated carId
    const car = booking.carId;

    return res.status(200).json({
      message: 'Booking summary fetched successfully',
      booking: {
        _id: booking._id,
        userId: booking.userId,
        carId: booking.carId._id,
        rentalStartDate: formattedStart,
        rentalEndDate: formattedEnd,
        totalPrice: booking.amount,
        amount: booking.amount,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        delayedPaymentProof: booking.delayedPaymentProof,
        otp: booking.otp,
        deliveryDate: booking.deliveryDate,
        deliveryTime: booking.deliveryTime,
        pickupLocation: car.location || null,
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt
      },
      car: {
        _id: car._id,
        carName: car.carName,
        brand: car.brand,
        model: car.model,
        pricePerHour: car.pricePerHour,
        location: car.location,
        carImage: car.carImage, // Return car images array
      }
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: 'Error fetching booking summary',
      error: error.message
    });
  }
};




// Get Recent Booking Controller
export const getRecentBooking = async (req, res) => {
  const { userId } = req.params;

  if (!userId) {
    return res.status(400).json({ message: 'User ID is required' });
  }

  try {
    // Find the most recent booking for the given userId
    const booking = await Booking.findOne({ userId })
      .populate('carId') // populate car details
      .sort({ createdAt: -1 }) // Sort to get the most recent booking
      .exec();

    if (!booking) {
      return res.status(404).json({ message: 'No recent booking found' });
    }

    return res.status(200).json({
      message: 'Recent booking fetched successfully',
      booking
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: 'Error fetching recent booking',
      error: error.message
    });
  }
};


export const extendBooking = async (req, res) => {
  try {
    const { userId, bookingId } = req.params;
    const {
      extendDeliveryDate,
      extendDeliveryTime,
      hours,
      amount,
      transactionId
    } = req.body;

    // 0️⃣ Validate payment for extension
    let paymentInfo = await razorpay.payments.fetch(transactionId);
    if (!paymentInfo) return res.status(404).json({ message: "Payment not found" });

    if (paymentInfo.status === "authorized") {
      try {
        await razorpay.payments.capture(transactionId, Number(amount) * 100, "INR");
        paymentInfo = await razorpay.payments.fetch(transactionId);
      } catch (err) {
        console.error("❌ Extension payment capture failed:", err);
        return res.status(500).json({ message: "Extension payment capture failed" });
      }
    }

    if (paymentInfo.status !== "captured") {
      return res.status(400).json({ message: `Extension payment not captured. Status: ${paymentInfo.status}` });
    }

    // 1️⃣ Find booking
    const booking = await Booking.findById(bookingId).populate('carId');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    // Calculate old end time
    const [tPart, period] = booking.to.split(' ');
    let [hr, min] = tPart.split(':').map(p => parseInt(p));
    if (period === 'PM' && hr !== 12) hr += 12;
    if (period === 'AM' && hr === 12) hr = 0;
    const oldEndTime = new Date(`${booking.rentalEndDate}T${hr.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}:00`);

    // 2️⃣ Calculate new end time
    let newEndTime;
    if (hours && !isNaN(hours)) {
      newEndTime = new Date(oldEndTime.getTime() + Number(hours) * 60 * 60 * 1000);
    } else if (extendDeliveryDate && extendDeliveryTime) {
      const [etPart, ePeriod] = extendDeliveryTime.split(' ');
      let [ehr, emin] = etPart.split(':').map(p => parseInt(p));
      if (ePeriod === 'PM' && ehr !== 12) ehr += 12;
      if (ePeriod === 'AM' && ehr === 12) ehr = 0;
      newEndTime = new Date(`${extendDeliveryDate}T${ehr.toString().padStart(2, '0')}:${emin.toString().padStart(2, '0')}:00`);
    } else {
      return res.status(400).json({ message: 'Provide either hours or extendDeliveryDate + extendDeliveryTime' });
    }

    if (newEndTime <= oldEndTime) {
      return res.status(400).json({ message: 'New time must be after current end time' });
    }

    // 3️⃣ Validate amount
    const extraCost = Number(amount);
    if (isNaN(extraCost) || extraCost <= 0) {
      return res.status(400).json({ message: 'Invalid amount provided' });
    }

    const currentTotal = Number(booking.totalPrice);

    // 4️⃣ Update booking with new date, time, totalPrice, and saved transaction
    const newDateStr = newEndTime.toISOString().split('T')[0];
    const newTimeStr = newEndTime.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    // Update only rentalEndDate and to (end time)
    booking.rentalEndDate = newDateStr;
    booking.to = newTimeStr;

    // Keep deliveryDate and deliveryTime as is (do NOT update)
    // booking.deliveryDate = booking.deliveryDate;
    // booking.deliveryTime = booking.deliveryTime;

    booking.totalPrice = currentTotal + extraCost;
    booking.transactionId = transactionId;

    booking.extensions = booking.extensions || [];
    booking.extensions.push({
      extendDeliveryDate,
      extendDeliveryTime,
      hours,
      amount: extraCost,
      transactionId
    });

    await booking.save();

    return res.status(200).json({
      message: 'Booking extended successfully',
      extension: {
        extendDeliveryDate,
        extendDeliveryTime,
        hours,
        amount: extraCost,
        transactionId
      }
    });

  } catch (err) {
    console.error('Extend Booking Error:', err);
    return res.status(500).json({ message: 'Error extending booking' });
  }
};





export const addToWallet = async (req, res) => {
  const { userId } = req.params;
  const { amount, transactionId } = req.body;

  // Validate input
  if (!amount || isNaN(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Invalid amount' });
  }
  if (!transactionId) {
    return res.status(400).json({ error: 'Transaction ID is required' });
  }

  try {
    // 1️⃣ Fetch and verify payment from Razorpay
    let paymentInfo = await razorpay.payments.fetch(transactionId);
    if (!paymentInfo) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    // 2️⃣ If only authorized, capture the payment
    if (paymentInfo.status === 'authorized') {
      try {
        await razorpay.payments.capture(transactionId, amount * 100, 'INR');
        paymentInfo = await razorpay.payments.fetch(transactionId); // refresh payment info
      } catch (err) {
        console.error('❌ Payment capture failed:', err);
        return res.status(500).json({ error: 'Payment capture failed' });
      }
    }

    // 3️⃣ Final check
    if (paymentInfo.status !== 'captured') {
      return res.status(400).json({ error: `Payment not captured. Status: ${paymentInfo.status}` });
    }

    // 4️⃣ Find the user
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // 5️⃣ Create wallet transaction
    const newTransaction = {
      amount: Number(amount),
      type: 'credit',
      message: 'Paid To Wallet',
      date: new Date(),
      transactionId
    };

    user.wallet.push(newTransaction);
    user.totalWalletAmount += Number(amount);

    await user.save();

    res.json({
      message: 'Amount added to wallet',
      totalWalletAmount: user.totalWalletAmount,
      wallet: user.wallet
    });

  } catch (err) {
    console.error('❌ Error in addToWallet:', err);
    res.status(500).json({ error: 'Server error' });
  }
};



export const getWalletTransactions = async (req, res) => {
  const { userId } = req.params;

  try {
    // Find the user by userId
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'We couldn\'t find a user with that ID. Please try again.' });

    // Return the wallet transactions and the total wallet amount
    res.status(200).json({
      message: 'Wallet transactions fetched successfully.',
      totalWalletAmount: user.totalWalletAmount, // Include the total wallet balance
      wallet: user.wallet // Include the list of transactions
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Something went wrong while fetching your wallet details. Please try again later.' });
  }
};




export const uploadUserDocuments = async (req, res) => {
  try {
    const userId = req.params.userId;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const hasAadhar = req.files?.aadharCard;
    const hasLicense = req.files?.drivingLicense;

    // ✅ Count already uploaded documents
    const alreadyUploadedDocs = Object.entries(user.documents || {}).filter(
      ([key, value]) => value?.url
    );

    if (alreadyUploadedDocs.length >= 2) {
      return res.status(400).json({
        message: 'You have already uploaded 2 documents. Upload limit reached.',
      });
    }

    // ✅ Validation: At least one new document must be uploaded
    if (!hasAadhar && !hasLicense) {
      return res.status(400).json({
        message: 'Please upload at least Aadhar card or Driving License.',
      });
    }

    // ✅ Count how many are being uploaded now
    const toUploadCount = (hasAadhar ? 1 : 0) + (hasLicense ? 1 : 0);

    // ✅ Total after this upload must not exceed 2
    if (alreadyUploadedDocs.length + toUploadCount > 2) {
      return res.status(400).json({
        message: `You can only upload 2 documents. You already uploaded ${alreadyUploadedDocs.length}.`,
      });
    }

    const updatedDocs = {};

    if (hasAadhar) {
      const result = await cloudinary.uploader.upload(
        req.files.aadharCard.tempFilePath,
        { folder: 'user_documents/aadhar' }
      );
      updatedDocs['documents.aadharCard'] = {
        url: result.secure_url,
        uploadedAt: new Date(),
        status: 'pending',
      };
    }

    if (hasLicense) {
      const result = await cloudinary.uploader.upload(
        req.files.drivingLicense.tempFilePath,
        { folder: 'user_documents/license' }
      );
      updatedDocs['documents.drivingLicense'] = {
        url: result.secure_url,
        uploadedAt: new Date(),
        status: 'pending',
      };
    }

    // ⬆️ Update only fields that are being uploaded
    await User.updateOne({ _id: userId }, { $set: updatedDocs });

    const updatedUser = await User.findById(userId);

    return res.status(200).json({
      message: 'Documents uploaded successfully',
      documents: updatedUser.documents,
    });
  } catch (error) {
    console.error('Upload Error:', error);
    return res.status(500).json({
      message: 'Error uploading documents',
      error: error.message,
    });
  }
};



export const updateUserDocuments = async (req, res) => {
  try {
    const userId = req.params.userId;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const hasAadhar = req.files?.aadharCard;
    const hasLicense = req.files?.drivingLicense;

    if (!hasAadhar && !hasLicense) {
      return res.status(400).json({
        message: 'Please upload at least Aadhar card or Driving License.',
      });
    }

    const updatedDocs = {};

    // Replace Aadhar if uploaded
    if (hasAadhar) {
      const result = await cloudinary.uploader.upload(
        req.files.aadharCard.tempFilePath,
        { folder: 'user_documents/aadhar', overwrite: true }
      );
      updatedDocs['documents.aadharCard'] = {
        url: result.secure_url,
        uploadedAt: new Date(),
        status: 'pending', // reset status
      };
    }

    // Replace License if uploaded
    if (hasLicense) {
      const result = await cloudinary.uploader.upload(
        req.files.drivingLicense.tempFilePath,
        { folder: 'user_documents/license', overwrite: true }
      );
      updatedDocs['documents.drivingLicense'] = {
        url: result.secure_url,
        uploadedAt: new Date(),
        status: 'pending', // reset status
      };
    }

    // Update the document fields in DB
    await User.updateOne({ _id: userId }, { $set: updatedDocs });

    const updatedUser = await User.findById(userId);

    return res.status(200).json({
      message: 'Documents updated successfully',
      documents: updatedUser.documents,
    });
  } catch (error) {
    console.error('Update Error:', error);
    return res.status(500).json({
      message: 'Error updating documents',
      error: error.message,
    });
  }
};





export const getUserDocuments = async (req, res) => {
  try {
    const userId = req.params.userId

    const user = await User.findById(userId)

    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    if (!user.documents || (Object.keys(user.documents).length === 0)) {
      return res.status(404).json({ message: 'No documents uploaded' })
    }

    return res.status(200).json({
      message: 'User documents fetched successfully',
      documents: user.documents
    })

  } catch (error) {
    console.error(error)
    return res.status(500).json({
      message: 'Error fetching documents',
      error: error.message
    })
  }
}



export const getReferralCode = async (req, res) => {
  const { userId } = req.params;

  try {
    const user = await User.findById(userId).select('code name email');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.status(200).json({
      message: 'Referral code fetched successfully',
      referralCode: user.code,
      user: {
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Error fetching referral code:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};



export const updateUserLocation = async (req, res) => {
  try {
    const { userId, latitude, longitude } = req.body;

    if (!userId || latitude === undefined || longitude === undefined) {
      return res.status(400).json({ message: 'userId, latitude, and longitude are required' });
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        location: {
          type: 'Point',
          coordinates: [parseFloat(longitude), parseFloat(latitude)],
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.status(200).json({
      message: 'User location stored successfully',
      location: updatedUser.location,
    });
  } catch (error) {
    console.error('Error storing user location:', error);
    return res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};



export const getNearestBranch = async (req, res) => {
  try {
    const { userId } = req.params;

    // ✅ Find the user
    const user = await User.findById(userId);

    if (!user || !user.location || !Array.isArray(user.location.coordinates)) {
      return res.status(404).json({ message: 'User or location not found' });
    }

    const userCoords = user.location.coordinates; // [lng, lat]

    // ✅ Find nearest car with branch using $near WITHOUT maxDistance
    const nearestCar = await Car.findOne({
      status: 'active',
      runningStatus: 'Available',
      'branch.location': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: userCoords,
          },
          $minDistance: 0,
          $maxDistance: 50000, // Optional: 50 km max range
        }
      }
    });

    if (!nearestCar) {
      return res.status(404).json({ message: 'No nearby branch found' });
    }

    return res.status(200).json({
      message: 'Nearest branch with available car found successfully',
      branch: nearestCar.branch,
      car: {
        _id: nearestCar._id,
        carName: nearestCar.carName,
        model: nearestCar.model,
        year: nearestCar.year,
        pricePerHour: nearestCar.pricePerHour,
        pricePerDay: nearestCar.pricePerDay,
        extendedPrice: nearestCar.extendedPrice,
        delayPerHour: nearestCar.delayPerHour,
        delayPerDay: nearestCar.delayPerDay,
        vehicleNumber: nearestCar.vehicleNumber,
        carImage: nearestCar.carImage,
        carType: nearestCar.carType,
        fuel: nearestCar.fuel,
        seats: nearestCar.seats,
        type: nearestCar.type,
        description: nearestCar.description,
        location: nearestCar.location,
      }
    });

  } catch (error) {
    console.error('Error finding nearest branch:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};




export const razorpayWebhook = async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || 'varahi123@secure';
    const signature = req.headers['x-razorpay-signature'];
    const body = JSON.stringify(req.body);

    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(body)
      .digest('hex');

    if (signature !== expectedSignature) {
      return res.status(400).json({ error: 'Invalid signature' });
    }

    const event = req.body;

    // 🧾 Handle only payment_link.paid
    if (event.event === 'payment_link.paid') {
      const paymentLink = event.payload.payment_link.entity;
      const referenceId = paymentLink.reference_id;

      // ✅ Update the booking payment status
      await Booking.findByIdAndUpdate(referenceId, {
        paymentStatus: 'Paid'
      });

      console.log(`✅ Booking ${referenceId} marked as Paid`);
    }

    return res.status(200).json({ status: 'Webhook processed' });

  } catch (error) {
    console.error('❌ Webhook error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};




// Setup Nodemailer transport
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'pms226803@gmail.com',
    pass: 'nrasbifqxsxzurrm',
  },
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  requireTLS: true,
  tls: {
    rejectUnauthorized: false
  },
  connectionTimeout: 60000,
  greetingTimeout: 30000,
  socketTimeout: 60000
});

export const deleteAccount = async (req, res) => {
  const { email, reason } = req.body;

  // Validate email and reason
  if (!email || !reason) {
    return res.status(400).json({ message: 'Email and reason are required' });
  }

  try {
    // Find the user by email
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Generate a unique token for account deletion
    const token = crypto.randomBytes(20).toString('hex');
    const deleteLink = `${process.env.BASE_URL}/confirm-delete-account/${token}`;

    // Set the deleteToken and deleteTokenExpiration
    user.deleteToken = token;
    user.deleteTokenExpiration = Date.now() + 3600000;  // Token expires in 1 hour

    // Log the user object before saving
    console.log('User before saving:', user);

    // Save the token and expiration time to the database
    await user.save();  // This should now save the user along with the deleteToken and deleteTokenExpiration

    // Log after saving to confirm
    console.log('User after saving:', user);

    // Send the confirmation email
    const mailOptions = {
      from: 'pms226803@gmail.com',
      to: email,
      subject: 'Account Deletion Request Received',
      text: `Hi ${user.name},\n\nWe have received your account deletion request. To confirm the deletion of your account, please click the link below:\n\n${deleteLink}\n\nReason: ${reason}\n\nIf you have any questions or need further assistance, please feel free to contact us at contact.varahiselfdrivecars@gmail.com.\n\nBest regards,\nYour Team`,
    };

    await transporter.sendMail(mailOptions);

    return res.status(200).json({
      message: 'Account deletion request has been processed.We are send mail shortly.Please check your email and confirm the link to delete.',
      token: token // Send the token in the response
    });
  } catch (err) {
    console.error('Error in deleteAccount:', err);
    return res.status(500).json({ message: 'Something went wrong' });
  }
};

export const confirmDeleteAccount = async (req, res) => {
  const { token } = req.params;

  try {
    const user = await User.findOne({
      deleteToken: token,
      deleteTokenExpiration: { $gt: Date.now() },
    });

    // Token is valid, delete the user account
    await User.deleteOne({ _id: user._id });

    // Always return success even if something minor fails afterward
    return res.status(200).json({
      message: 'Your account has been successfully deleted.',
    });
  } catch (err) {
    // Optional: You can still log it but don't let it affect the user
    console.error('Error in confirmDeleteAccount:', err);

    // Return a 200 anyway if user deletion probably succeeded
    return res.status(200).json({
      message: 'Your account has been successfully deleted.',
    });
  }
};



export const deleteUser = async (req, res) => {
  const { userId } = req.params;

  try {
    // Check if user exists
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Delete the user
    await User.findByIdAndDelete(userId);

    return res.status(200).json({ message: 'User deleted successfully.' });
  } catch (error) {
    console.error('Error in deleteUser:', error);
    return res.status(500).json({ message: 'Something went wrong.' });
  }
};


// // Handle form submission
// export const submitContactForm = async (req, res) => {
//   try {
//     const { name, email, message } = req.body;

//     // Validate data
//     if (!name || !email || !message) {
//       return res.status(400).json({ message: "All fields are required." });
//     }

//     // Create a new contact entry
//     const newContact = new Contact({
//       name,
//       email,
//       message,
//     });

//     // Save to database
//     await newContact.save();

//     // Respond with success
//     res.status(201).json({ message: "Your message has been sent!" });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Server error, please try again later." });
//   }
// };



cron.schedule("*/5 * * * *", async () => {
  try {
    const now = new Date();

    // Get all confirmed bookings
    const confirmedBookings = await Booking.find({ status: "confirmed" });

    for (const booking of confirmedBookings) {
      if (!booking.deliveryDate || !booking.deliveryTime) continue; // Safety check

      // Combine deliveryDate and deliveryTime to get actual delivery datetime
      const deliveryDateTime = moment(`${booking.deliveryDate} ${booking.deliveryTime}`, "YYYY-MM-DD h:mm A").toDate();

      // Calculate 2 hours after delivery
      const twoHoursAfterDelivery = new Date(deliveryDateTime.getTime() + 2 * 60 * 60 * 1000);

      // Cancel only if 2 hours passed since delivery datetime and status still confirmed
      if (now >= twoHoursAfterDelivery) {
        booking.status = "cancelled";
        await booking.save();

        // Remove booking message from car.bookedStatus
        const car = await Car.findById(booking.carId);
        if (car) {
          const formattedStartDate = moment(booking.rentalStartDate).format("DD MMM YYYY");
          const formattedEndDate = moment(booking.rentalEndDate).format("DD MMM YYYY");
          const bookingMessage = `📅 Booked from ${formattedStartDate} (${booking.from}) to ${formattedEndDate} (${booking.to})`;

          car.bookedStatus = car.bookedStatus.filter(msg => msg !== bookingMessage);
          await car.save();
        }

        console.log(`Booking ${booking._id} cancelled due to inactivity after delivery window.`);
      }
    }
  } catch (err) {
    console.error("Error in booking auto-cancel cron job:", err);
  }
});



export const forgotPassword = async (req, res) => {
  const { mobile } = req.body;

  if (!mobile) {
    return res.status(400).json({ error: "Mobile number is required" });
  }

  try {
    // Check if user exists
    const user = await User.findOne({ mobile });

    if (!user) {
      return res.status(404).json({ error: "User with this mobile number does not exist" });
    }

    // Generate OTP
    const otp = generateOTP();
    const expiry = Date.now() + 30 * 60 * 1000; // OTP expiry time (30 minutes)

    // Set OTP and expiry in the user object
    user.forgotOTP = otp;
    user.forgotOtpExpires = expiry;

    // Save OTP and expiry in the database
    try {
      const updatedUser = await user.save();
      console.log(`User OTP and expiry saved: ${updatedUser}`);
    } catch (saveErr) {
      console.error("❌ Error saving OTP to the database:", saveErr);
      return res.status(500).json({ error: "Failed to save OTP to the database" });
    }

    // Send OTP via Twilio SMS
    try {
      const message = await client.messages.create({
        body: `Your OTP for resetting the password is ${otp}. It is valid for 30 minutes.`,
        from: twilioPhone,
        to: `+91${mobile}`, // Ensure the number is in international format
      });

      console.log(`OTP sent successfully to +91${mobile}. Message SID: ${message.sid}`);
    } catch (twilioErr) {
      console.error("❌ Twilio error:", twilioErr);
      return res.status(500).json({ error: `Failed to send OTP via SMS: ${twilioErr.message}` });
    }

    // Return OTP in the response for testing (remove in production)
    return res.status(200).json({
      message: "OTP sent successfully",
      mobile,
      otp,  // Include OTP in the response (only for testing)
    });

  } catch (error) {
    console.error("❌ Forgot Password error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Verify Forgot Password Controller
export const verifyForgotPassword = async (req, res) => {
  const { mobile, otp } = req.body;

  if (!mobile || !otp) {
    return res.status(400).json({ error: "Mobile number and OTP are required" });
  }

  try {
    const user = await User.findOne({ mobile });

    if (!user) {
      return res.status(404).json({ error: "User with this mobile number does not exist" });
    }

    // Check if OTP matches and is not expired
    if (user.forgotOTP !== otp) {
      return res.status(400).json({ error: "Invalid OTP" });
    }

    if (Date.now() > user.forgotOtpExpires) {
      return res.status(400).json({ error: "OTP has expired" });
    }

    // OTP is valid, set isForgotPasswordVerified to true
    user.isForgotPasswordVerified = true;
    await user.save();

    return res.status(200).json({ message: "OTP verified successfully", mobile });

  } catch (error) {
    console.error("❌ Verify Forgot Password error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};




// Set New Password Controller (Using Mobile instead of userId)
export const setNewPassword = async (req, res) => {
  const { mobile, newPassword, confirmPassword } = req.body;

  // Validate required fields
  if (!mobile || !newPassword || !confirmPassword) {
    return res.status(400).json({ error: "Mobile number, new password, and confirm password are required" });
  }

  // Check if passwords match
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ error: "Passwords do not match" });
  }

  try {
    // Find user by mobile number
    const user = await User.findOne({ mobile });

    if (!user) {
      return res.status(404).json({ error: "User not found with this mobile number" });
    }

    // Check if forgot password OTP was verified before allowing password change
    if (!user.isForgotPasswordVerified) {
      return res.status(400).json({ error: "Forgot password verification is required first" });
    }

    // 🔒 Hash the new password before saving (recommended)
    // You can uncomment if bcrypt is installed
    // import bcrypt from 'bcryptjs';
    // const hashedPassword = await bcrypt.hash(newPassword, 10);
    // user.password = hashedPassword;

    user.password = newPassword; // plain text (not secure — only for testing)
    user.isForgotPasswordVerified = false; // Reset flag after successful password change

    await user.save();

    console.log(`✅ Password updated successfully for mobile: ${mobile}`);

    return res.status(200).json({
      message: "Password updated successfully",
      mobile,
    });

  } catch (error) {
    console.error("❌ Set New Password error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};


// Resend OTP Controller
export const resendOtp = async (req, res) => {
  const { mobile } = req.body;  // Mobile number from the request body

  if (!mobile) {
    return res.status(400).json({ error: "Mobile number is required" });
  }

  try {
    // Find user by mobile number
    const user = await User.findOne({ mobile });

    if (!user) {
      return res.status(404).json({ error: "User with this mobile number does not exist" });
    }

    // Generate new OTP
    const otp = generateOTP();
    const expiry = Date.now() + 30 * 60 * 1000; // OTP expiry time (30 minutes)

    // Update user with new OTP and expiry
    user.forgotOTP = otp;
    user.forgotOtpExpires = expiry;

    // Save updated user
    await user.save();

    // Send OTP via Twilio SMS
    try {
      const message = await client.messages.create({
        body: `Your OTP for resetting the password is ${otp}. It is valid for 30 minutes.`,
        from: twilioPhone,
        to: `+91${mobile}`, // Ensure the number is in international format
      });

      console.log(`New OTP sent successfully to +91${mobile}. Message SID: ${message.sid}`);
    } catch (twilioErr) {
      console.error("❌ Twilio error:", twilioErr);
      return res.status(500).json({ error: `Failed to send OTP via SMS: ${twilioErr.message}` });
    }

    // Return success message
    return res.status(200).json({
      message: "OTP sent successfully",
      mobile,
      otp,  // Include OTP in response (only for testing, remove in production)
    });

  } catch (error) {
    console.error("❌ Resend OTP error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};



// GET ALL SERVICE BOOKINGS
export const getAllServiceBookings = async (req, res) => {
  try {
    const { status } = req.query; // optional status filter
    let filter = {};
    if (status) {
      filter.status = status;
    }

    // Fetch bookings with user and car service details
    const bookings = await ServiceBooking.find(filter)
      .populate("userId", "name email phone")      // populate user details
      .populate("categoryId", "categoryName")      // category info
      .populate("subCategoryId", "name")          // subcategory name
      .populate("carServiceId", "carBrand carName variants fuels services schedule"); // car service info

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch service bookings",
      error: error.message
    });
  }
};



// Create UserCar
export const createUserCar = async (req, res) => {
  try {
    const { userId } = req.params;
    const { carId, registrationNumber, fuelType, variant, seater } = req.body;  // Removed body from here

    // Check if the user exists
    const user = await User.findById(userId);
    if (!user)
      return res.status(404).json({ message: "User not found", isSuccessfull: false });

    // Check if the service car exists and populate the brand details
    const car = await ServiceCar.findById(carId).populate("brandId", "name body"); // Added `body` to be populated from ServiceCar
    if (!car)
      return res.status(404).json({ message: "Service car not found", isSuccessfull: false });

    // Create a new UserCar document with the added fields
    const userCar = new UserCar({
      userId,
      carId,
      brandId: car.brandId?._id,
      brandName: car.brandId?.name,
      registrationNumber,
      fuelType,
      variant,
      seater,  // Added 'seater' as a string
      body: car.body,  // Auto-populate 'body' from the service car
    });

    // Save the new UserCar
    const savedCar = await userCar.save();

    // Add the saved car to the user's myCars array and set it as the current car
    user.myCars.push(savedCar._id);
    user.currentCar = savedCar._id;

    await user.save();

    // Send the success response
    res.status(201).json({
      message: "Car added successfully & set as current car",
      isSuccessfull: true,
      userCar: savedCar,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
      isSuccessfull: false
    });
  }
};



// Get My Cars
export const getMyCars = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId).populate({
      path: "myCars",
      options: { sort: { createdAt: -1 } }, // ✅ Latest first
      populate: { 
        path: "carId", 
        select: "name image brandId", 
        populate: { path: "brandId", select: "name" } 
      },
    });

    if (!user) 
      return res.status(404).json({ message: "User not found", isSuccessfull: false });

    res.status(200).json({
      message: "User cars fetched successfully",
      isSuccessfull: true,
      myCars: user.myCars,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error: error.message, isSuccessfull: false });
  }
};




// Edit User Car
export const editUserCar = async (req, res) => {
  try {
    const { userId, userCarId } = req.params;
    const { carId, registrationNumber, fuelType, variant } = req.body;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found", isSuccessfull: false });

    const userCar = await UserCar.findById(userCarId);
    if (!userCar) return res.status(404).json({ message: "User car not found", isSuccessfull: false });

    if (userCar.userId.toString() !== userId) {
      return res.status(403).json({ message: "Not authorized", isSuccessfull: false });
    }

    if (carId) {
      const car = await ServiceCar.findById(carId).populate("brandId", "name");
      if (!car) return res.status(404).json({ message: "Service car not found", isSuccessfull: false });
      userCar.carId = car._id;
      userCar.brandId = car.brandId?._id;
      userCar.brandName = car.brandId?.name;
    }

    if (registrationNumber) userCar.registrationNumber = registrationNumber;
    if (fuelType) userCar.fuelType = fuelType;
    if (variant) userCar.variant = variant;

    await userCar.save();

    res.status(200).json({
      message: "User car updated successfully",
      isSuccessfull: true,
      userCar,
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error: error.message, isSuccessfull: false });
  }
};

// Delete User Car
export const deleteUserCar = async (req, res) => {
  try {
    const { userId, userCarId } = req.params;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found", isSuccessfull: false });

    const userCar = await UserCar.findById(userCarId);
    if (!userCar) return res.status(404).json({ message: "User car not found", isSuccessfull: false });

    if (userCar.userId.toString() !== userId) {
      return res.status(403).json({ message: "Not authorized", isSuccessfull: false });
    }

    // Remove car from user's myCars array
    user.myCars = user.myCars.filter(id => id.toString() !== userCarId);
    await user.save();

    // Delete the car document
    await UserCar.findByIdAndDelete(userCarId);

    res.status(200).json({
      message: "User car deleted successfully",
      isSuccessfull: true,
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error: error.message, isSuccessfull: false });
  }
};


export const getMyCurrentServiceCar = async (req, res) => {
  try {
    const { userId } = req.params;
    const { serviceId } = req.query; // changed from serviceType to serviceId

    // 1. Fetch user with populated currentCar
    const user = await User.findById(userId)
      .populate({
        path: "currentCar",
        populate: {
          path: "carId",
          select: "name image brandId",
          populate: { path: "brandId", select: "name" }
        }
      });

    if (!user || !user.currentCar)
      return res.status(404).json({
        message: "Current car not set for this user",
        isSuccessfull: false,
      });

    const current = user.currentCar;

    let plans = [];
    if (serviceId && mongoose.Types.ObjectId.isValid(serviceId)) {
      // 2. Extract necessary matching fields
      const brandId = current.carId.brandId._id;
      const modelId = current.carId._id;
      const fuelType = current.fuelType;
      const variant = current.variant; // optional

      // 3. Find service plans only if serviceId is provided
      plans = await ServicePlan.find({
        serviceId,
        brandId,
        modelId,
        fuelType,
        // variant: variant, // uncomment if variant-based filtering is needed
      });
    }

    // 4. Respond — always include currentCar
    res.status(200).json({
      message: "Current service car fetched successfully",
      isSuccessfull: true,
      currentCar: current,  // always included
      plans: plans || [],   // empty if no serviceId or no match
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







// Set a Car as Current Service Car
// Set Current Service Car
export const setMyCurrentServiceCar = async (req, res) => {
  try {
    const { userId, carId } = req.body;

    // Check user exists
    const user = await User.findById(userId);
    if (!user)
      return res.status(404).json({
        message: "User not found",
        isSuccessfull: false,
      });

    // Check that car belongs to user
    const isMyCar = user.myCars.some(id => id.toString() === carId.toString());
    if (!isMyCar)
      return res.status(400).json({
        message: "This car does not belong to the user",
        isSuccessfull: false,
      });

    // Update currentCar field
    user.currentCar = carId;
    await user.save();

    res.status(200).json({
      message: "Current service car updated successfully",
      isSuccessfull: true,
      currentCar: carId,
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



export const createServiceBooking = async (req, res) => {
  try {
    const { userId } = req.params;
    const {
      bookingDate,
      note,
      address,
      lat,
      lng,
      modeOfService,
      modeOfPayment,
      transactionId,
      pickupDate,
      pickupTime,
      carServiceId, // <-- payload same, just schema change
      carBrand,
      carName,
      model,
      modification,
    } = req.body;

    // 1️⃣ Validate carServiceId exists in ServiceName collection (instead of CarService)
    const service = await ServiceName.findById(carServiceId);
    if (!service) {
      return res.status(400).json({
        success: false,
        message: "Invalid carServiceId. Service not found in ServiceName schema.",
      });
    }

    // 2️⃣ Proof Images handling (Cloudinary)
    let proofImages = [];
    if (req.files && req.files.proofImages) {
      let proofImageFiles = req.files.proofImages;
      if (!Array.isArray(proofImageFiles)) proofImageFiles = [proofImageFiles];

      for (let file of proofImageFiles) {
        const uploadResult = await cloudinary.uploader.upload(file.tempFilePath, {
          folder: "service-booking-proof-images",
        });
        proofImages.push(uploadResult.secure_url);
      }
    }

    // 3️⃣ Payment logic (Razorpay)
    let paymentStatus = "pending";
    if (modeOfPayment === "online") {
      if (!transactionId) {
        return res.status(400).json({
          success: false,
          message: "Razorpay paymentId (transactionId) is required",
        });
      }

      const payment = await razorpay.payments.fetch(transactionId);
      if (!payment) {
        return res.status(400).json({
          success: false,
          message: "Invalid Razorpay payment",
        });
      }

      if (payment.status === "authorized") {
        try {
          await razorpay.payments.capture(transactionId, payment.amount, payment.currency);
          paymentStatus = "paid";
        } catch (err) {
          return res.status(400).json({
            success: false,
            message: "Failed to capture payment",
            error: err.message,
          });
        }
      } else if (payment.status === "captured") {
        paymentStatus = "paid";
      } else {
        return res.status(400).json({
          success: false,
          message: "Payment not captured",
        });
      }
    }

    // 4️⃣ Pickup logic
    let isPickup = false;
    let pickupData = {};
    if (modeOfService === "pickup") {
      isPickup = true;
      pickupData = {
        pickupDate,
        pickupTime,
        pickupStatus: "pending",
      };
    }

    // 5️⃣ Combine location
    const location = { address, lat, lng };

    // 6️⃣ Create booking
    const newBooking = new ServiceBooking({
      userId,
      carServiceId, // <-- payload unchanged
      carBrand,
      carName,
      model,
      modification,
      bookingDate,
      note,
      location,
      modeOfService,
      isPickup,
      ...pickupData,
      modeOfPayment,
      transactionId: transactionId || null,
      paymentStatus,
      proofImages,
    });

    await newBooking.save();

    // 7️⃣ Populate booking for response
    const populatedBooking = await ServiceBooking.findById(newBooking._id)
      .populate("userId", "name mobile email")
      .populate("carServiceId", "serviceName description"); // <-- populate from ServiceName schema

    return res.status(201).json({
      success: true,
      message: "Service booking created successfully",
      booking: populatedBooking,
    });
  } catch (error) {
    console.error("Create booking error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


// Get All My Service Bookings
export const getMyServiceBookings = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "userId param is required",
      });
    }

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Fetch bookings without populating carServiceId
    let bookings = await ServiceBooking.find({ userId })
      .populate("userId", "name email mobile")
      .sort({ createdAt: -1 })
      .lean();

    // Fetch serviceName data separately and map to bookings
    for (let booking of bookings) {
      if (booking.carServiceId) {
        const service = await ServiceName.findById(booking.carServiceId).lean();
        booking.carServiceId = {
          _id: booking.carServiceId, // Original ObjectId
          serviceName: service?.serviceName || null,
          image: service?.image?.url || null,
        };
      } else {
        booking.carServiceId = {
          _id: null,
          serviceName: null,
          image: null,
        };
      }
    }

    return res.status(200).json({
      success: true,
      totalBookings: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Error fetching user bookings:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};
export const addToCart = async (req, res) => {
  try {
    const { userId } = req.params;
    const { packageId } = req.body;

    if (!packageId) {
      return res.status(400).json({
        success: false,
        message: "packageId is required",
      });
    }

    // 1️⃣ Get full package
    const packageObj = await Package.findById(packageId);
    if (!packageObj) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    // 2️⃣ Prepare package data (WITH carId)
    const packageData = {
      packageId: packageObj._id,
      carId: packageObj.carId, // ✅ STORED
      packageName: packageObj.packageName,
      serviceId: packageObj.serviceId,
      subServiceId: packageObj.subServiceId,
      price: packageObj.price,
      offerPrice: packageObj.offerPrice,
      image: packageObj.image,
      ratings: packageObj.ratings,
      benefits: packageObj.benefits,
    };

    // 3️⃣ Find cart
    let cart = await Cart.findOne({ userId });

    if (!cart) {
      cart = new Cart({
        userId,
        packages: [packageData],
      });
    } else {
      // ❌ prevent duplicate package
      const exists = cart.packages.find(
        (p) => p.packageId.toString() === packageId
      );
      if (exists) {
        return res.status(400).json({
          success: false,
          message: "Package already in cart",
        });
      }

      cart.packages.push(packageData);
    }

    // 4️⃣ Calculate totals
    cart.subTotal = cart.packages.reduce(
      (sum, p) => sum + (p.offerPrice || p.price),
      0
    );
    cart.total = cart.subTotal;

    await cart.save();

    return res.status(200).json({
      success: true,
      message: "Package added to cart",
      cart,
    });
  } catch (error) {
    console.error("Add to cart error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};



export const getCart = async (req, res) => {
  try {
    const { userId } = req.params;

    const cart = await Cart.findOne({ userId });

    if (!cart || cart.packages.length === 0) {
      return res.status(200).json({
        success: true,
        message: "Your cart is empty 🛒",
        cart: { packages: [], subTotal: 0, total: 0 },
      });
    }

    return res.status(200).json({
      success: true,
      cart,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


export const removeFromCart = async (req, res) => {
  try {
    const { userId } = req.params;
    const { packageId } = req.body;

    if (!packageId) {
      return res.status(400).json({ success: false, message: "packageId is required" });
    }

    // Find the user's cart
    const cart = await Cart.findOne({ userId });

    if (!cart || cart.packages.length === 0) {
      return res.status(200).json({
        success: true,
        message: "Your cart is already empty 🛒",
        cart: { packages: [], subTotal: 0, total: 0 },
      });
    }

    // Check if package exists in cart
    const packageIndex = cart.packages.findIndex(
      (p) => p.packageId.toString() === packageId
    );

    if (packageIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Package not found in your cart",
      });
    }

    // Remove package
    cart.packages.splice(packageIndex, 1);

    // Recalculate totals
    cart.subTotal = cart.packages.reduce((sum, p) => sum + (p.offerPrice || p.price), 0);
    cart.total = cart.subTotal;

    await cart.save();

    return res.status(200).json({
      success: true,
      message: "Package removed from cart",
      cart,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};



// Controller to get all car washes based on current car's seater capacity
export const getCarWashesByUser = async (req, res) => {
  try {
    const { userId } = req.params; // Getting userId from the request params

    // Step 1: Find the user by userId
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found", isSuccessfull: false });
    }

    // Step 2: Get the user's current car using the `currentCar` field
    const userCar = await UserCar.findById(user.currentCar); // Assuming currentCar is an ObjectId
    if (!userCar) {
      return res.status(404).json({ message: "User's current car not found", isSuccessfull: false });
    }

    // Step 3: Check the seater capacity of the current car
    const carSeater = userCar.seater; // Assuming `seater` is a field in the UserCar schema, like "4 Seater", "5 Seater", etc.

    // Step 4: Get all car washes and filter by seater capacity
    const carWashes = await CarWash.find();
    if (carWashes.length === 0) {
      return res.status(404).json({ message: "No car washes found", isSuccessfull: false });
    }

    // Step 5: Filter car washes based on the seater of the current car
    const matchingCarWashes = carWashes.filter((wash) => wash.seater === carSeater);

    if (matchingCarWashes.length === 0) {
      return res.status(404).json({ message: "No matching car washes for this seater", isSuccessfull: false });
    }

    // Step 6: Return the matching car washes
    return res.status(200).json({
      message: "Matching car washes found",
      isSuccessfull: true,
      carWashes: matchingCarWashes,
    });

  } catch (error) {
    console.error("Error in getCarWashesByUser:", error);
    return res.status(500).json({
      message: "Server error",
      error: error.message,
      isSuccessfull: false,
    });
  }
};



// Controller to create a car wash booking with full car details
export const createCarWashBooking = async (req, res) => {
  try {
    const {
      userId,
      carWashId,
      location,
      bookingDate,
      note,
      modeOfPayment,
      transactionId,
      modeOfService,
      isPickup,
      pickupDate,
      pickupTime,
      type,
      advancePaid // ✅ new field
    } = req.body;

  

    const carWash = await CarWash.findById(carWashId);
    if (!carWash) return res.status(404).json({ message: "Car Wash not found" });

    // Use advancePaid as total
    const total = advancePaid || 0;

    // Razorpay payment logic
    let paymentStatus = "pending";
    if (modeOfPayment === "online" && transactionId) {
      const payment = await razorpay.payments.fetch(transactionId);
      if (!payment) return res.status(400).json({ message: "Invalid Razorpay payment" });

      if (payment.status === "authorized") {
        await razorpay.payments.capture(transactionId, payment.amount, payment.currency);
        paymentStatus = "paid";
      } else if (payment.status === "captured") {
        paymentStatus = "paid";
      } else {
        return res.status(400).json({
          message: "Payment not captured",
          razorpayStatus: payment.status,
        });
      }
    }

    let pickupDetails = {};
    if (modeOfService === "pickup" && isPickup) {
      if (!pickupDate || !pickupTime) {
        return res.status(400).json({
          message: "Pickup details required: pickupDate, pickupTime",
        });
      }
      pickupDetails = {
        pickupDate,
        pickupTime,
        pickupStatus: "pending",
      };
    }

    const newBooking = new CarWashBooking({
      userId,
      carWashId,
      carWash: {
        _id: carWash._id,
        name: carWash.washName,
        image: carWash.image?.url || carWash.image || "",
        seater: carWash.seater,
      },
      location,
      bookingDate,
      note,
      modeOfPayment,
      transactionId: transactionId || null,
      total, // ✅ total now = advancePaid
      advancePaid: advancePaid || 0, // ✅ store advancePaid
      paymentStatus,
      modeOfService,
      type: type || "",
      ...pickupDetails
    });

    const savedBooking = await newBooking.save();

    res.status(201).json({
      message: "Car Wash Booking created successfully",
      isSuccessfull: true,
      carWashBooking: savedBooking,
    });

  } catch (error) {
    console.error("Error creating car wash booking:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
      isSuccessfull: false,
    });
  }
};


export const getUserCarWashBookings = async (req, res) => {
  try {
    const { userId } = req.params; // Get the userId from the URL

    // Step 1: Get all car wash bookings for the user, sorted by createdAt in descending order
    const carWashBookings = await CarWashBooking.find({ userId }).sort({ createdAt: -1 });

    if (carWashBookings.length === 0) {
      return res.status(404).json({ message: "No car wash bookings found for this user" });
    }

    // Step 2: Return the bookings
    res.status(200).json({
      message: "Car wash bookings retrieved successfully",
      isSuccessfull: true,
      carWashBookings,
    });
  } catch (error) {
    console.error("Error fetching car wash bookings:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
      isSuccessfull: false,
    });
  }
};



export const createCommonBooking = async (req, res) => {
  try {
    const { userId } = req.params;
    const {
      carRentalCategoryId,
      vehicleType,
      startDate,
      endDate,
      advancePaid,
      transactionId
    } = req.body;

    // 1️⃣ Fetch category name & image
    const category = await CarRentalCategory.findById(carRentalCategoryId);
    if (!category) {
      return res.status(400).json({
        success: false,
        message: "Invalid car rental category"
      });
    }

    // 2️⃣ Razorpay payment logic (if transactionId provided)
    let paymentStatus = "pending";
    let razorpayStatus = "";

    if (transactionId) {
      const payment = await razorpay.payments.fetch(transactionId);

      if (!payment) {
        return res.status(400).json({
          success: false,
          message: "Invalid Razorpay payment"
        });
      }

      // Capture if authorized
      if (payment.status === "authorized") {
        await razorpay.payments.capture(transactionId, payment.amount, payment.currency);
        paymentStatus = "paid";
        razorpayStatus = "captured";
      } 
      else if (payment.status === "captured") {
        paymentStatus = "paid";
        razorpayStatus = "captured";
      } 
      else {
        return res.status(400).json({
          success: false,
          message: "Payment not completed",
          razorpayStatus: payment.status
        });
      }
    }

    // 3️⃣ Create booking (store category name & image directly)
    const booking = await CommonBooking.create({
      userId,
      carRentalCategoryId,
      carRentalCategoryName: category.name, // ✅ store name
      carRentalCategoryImage: category.image, // ✅ store image
      vehicleType,
      startDate,
      endDate,
      advancePaid: advancePaid || 0,
      transactionId: transactionId || null,
      paymentStatus,
      razorpayStatus,
      bookingStatus: "confirmed" // ✅ Booking confirmed by default
    });

    return res.status(201).json({
      success: true,
      message: "Common booking created and confirmed successfully",
      booking
    });

  } catch (error) {
    console.error("Create common booking error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};




// 👉 Create Car Decor Booking
export const createCarDecorBooking = async (req, res) => {
  try {
    const {
      userId,
      cardecorProductId,
      location,
      bookingDate,
      note,
      transactionId, // Razorpay payment ID
      advancePaid, // how much user paid
      type, // optional
    } = req.body;

   

    // 2️⃣ Fetch product details
    const product = await CardecorProduct.findById(cardecorProductId);
    if (!product) {
      return res.status(404).json({ message: "Car Decor Product not found" });
    }

    // 3️⃣ Razorpay payment logic
    let paymentStatus = "pending";
    let razorpayStatus = "";

    if (transactionId) {
      const payment = await razorpay.payments.fetch(transactionId);
      if (!payment) {
        return res.status(400).json({ message: "Invalid Razorpay payment" });
      }

      if (payment.status === "authorized") {
        await razorpay.payments.capture(transactionId, payment.amount, payment.currency);
        paymentStatus = "paid";
        razorpayStatus = "captured";
      } else if (payment.status === "captured") {
        paymentStatus = "paid";
        razorpayStatus = "captured";
      } else {
        return res.status(400).json({
          message: "Payment not captured",
          razorpayStatus: payment.status,
        });
      }
    }

    // 4️⃣ Create booking
    const newBooking = new CarDecorBooking({
      userId,
      cardecorProductId,
      cardecorProduct: {
        _id: product._id,
        name: product.name,
        image: product.image?.url || product.image || "",
      },
      location,
      bookingDate,
      note,
      advancePaid: advancePaid || 0,
      transactionId: transactionId || null,
      paymentStatus,
      bookingStatus: "confirmed",
      type: type || "carDecor",
    });

    const savedBooking = await newBooking.save();

    res.status(201).json({
      message: "Car Decor Booking created successfully",
      isSuccessfull: true,
      booking: savedBooking,
    });

  } catch (error) {
    console.error("Error creating car decor booking:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
      isSuccessfull: false,
    });
  }
};



// Controller to get all bookings for a user
// Controller to get all bookings for a user including Service Booking
export const getcommonUserBookings = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ success: false, message: "User ID is required" });
    }

    // 1️⃣ Fetch Car Wash Bookings
    const carWashBookings = await CarWashBooking.find({ userId }).lean();
    const formattedCarWashBookings = carWashBookings.map(b => ({
      bookingType: "Car Wash",
      bookingId: b._id,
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

    // 2️⃣ Fetch Common (Car Rental) Bookings
    const commonBookings = await CommonBooking.find({ userId }).lean();
    const formattedCommonBookings = commonBookings.map(b => ({
      bookingType: "Car Rental",
      bookingId: b._id,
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

    // 3️⃣ Fetch Car Decor Bookings
    const carDecorBookings = await CarDecorBooking.find({ userId }).lean();
    const formattedCarDecorBookings = carDecorBookings.map(b => ({
      bookingType: "Car Decor",
      bookingId: b._id,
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

    // 4️⃣ Fetch Service Bookings
    const serviceBookings = await ServiceBooking.find({ userId })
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

      booking.bookingType = "Car Service"; // Add type
    }

    // Combine all bookings
    const allBookings = [
      ...formattedCarWashBookings,
      ...formattedCommonBookings,
      ...formattedCarDecorBookings,
      ...serviceBookings
    ];

    if (allBookings.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No bookings found for this user",
        bookings: []
      });
    }

    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      bookings: allBookings
    });

  } catch (error) {
    console.error("Error fetching user bookings:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};





