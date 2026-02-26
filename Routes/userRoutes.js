import express from 'express';
import { 
    registerUser,
     //loginUser, 
     getUser, 
     createProfile, 
     editProfileImage, 
     getProfile,
     createBooking,
     getUserBookings,
     getBookingSummary,
     getRecentBooking,
     extendBooking,
     addToWallet,
     getWalletTransactions,
     uploadUserDocuments,
     getUserDocuments,
     payForBooking,
     getReferralCode,
     verifyOtp,
     //resendOTP,
     updateUserLocation,
     getNearestBranch,
     razorpayWebhook,
     deleteAccount,
     confirmDeleteAccount,
     deleteUser,
     updateUserDocuments,
     userLogin,
     completeBookingPayment,
     forgotPassword,
     verifyForgotPassword,
     setNewPassword,
     resendOtp,
     createServiceBooking,
     getAllServiceBookings,
     createUserCar,
     getMyCars,
     editUserCar,
     deleteUserCar,
     getMyCurrentServiceCar,
     setMyCurrentServiceCar,
     getMyServiceBookings,
     addToCart,
     getCart,
     removeFromCart,
     getCarWashesByUser,
     createCarWashBooking,
     getUserCarWashBookings,
     createCommonBooking,
     createCarDecorBooking,
     getcommonUserBookings,
    } from '../Controller/UserController.js'; // Import UserController

const router = express.Router();




// Registration Route
router.post('/register', registerUser);

// Login Route
//router.post('/login', loginUser);
router.post('/loginuser', userLogin);
//router.post("/resend-otp", resendOTP);
router.post('/verify-otp', verifyOtp);
// Get user details (GET)
router.get('/get-user/:userId', getUser);  // Adding a middleware to verify JWT token

// Update user details (PUT)
// Create a new profile with Form Data (including profile image)
router.post('/create-profile/:userId', createProfile);  // Profile creation with userId in params

// Edit the user profile by userId
router.put('/edit-profile/:userId', editProfileImage);  // Profile editing by userId

// Get the user profile by userId
router.get('/get-profile/:id', getProfile);  // Get profile by userId
router.post('/create-booking', createBooking);  // Get profile by userId
router.post("/complete-payment/:userId/:bookingId", completeBookingPayment);
// Assuming you're using Express router
router.get('/bookings/:userId', getUserBookings);
router.get('/booking-summary/:userId/:bookingId', getBookingSummary);
router.post('/pay/:userId/:bookingId', payForBooking);
router.get('/recent-booking/:userId', getRecentBooking);
router.put('/extendbookings/:userId/:bookingId', extendBooking);

// Route to add amount to wallet
router.post('/addamount/:userId', addToWallet)
router.get('/getwallet/:userId', getWalletTransactions)
router.post('/uploaddocuments/:userId', uploadUserDocuments)
router.put('/updatedocuments/:userId', updateUserDocuments)
router.post('/add-location', updateUserLocation)
router.get('/nearestbranch/:userId', getNearestBranch)
router.get('/documents/:userId', getUserDocuments)
router.get('/getreffercode/:userId', getReferralCode)
router.post('/deleteaccount', deleteAccount)
router.get('/confirm-delete-account/:token', confirmDeleteAccount);
router.delete('/delete-user/:userId', deleteUser);



router.post('/razorpay-webhook', express.json({ type: '*/*' }), razorpayWebhook);


// Route for initiating forgot password (sending OTP)
router.post('/forgot-password', forgotPassword);  

// Route for verifying OTP for forgot password
router.post('/verify-forgot-password', verifyForgotPassword);  

// Route for setting the new password after OTP verification
// User ID is passed as a URL parameter
router.post('/set-new-password', setNewPassword); 
router.post('/resendotp', resendOtp);  

router.post("/carservicebooking/:userId", createServiceBooking);
router.get("/allservicebooking/:userId", getMyServiceBookings);

router.post("/createmycar/:userId", createUserCar);

router.get("/mycars/:userId", getMyCars);

router.put("/editusercar/:userId/:userCarId", editUserCar);

router.delete("/deleteusercar/:userId/:userCarId", deleteUserCar);

router.get("/mycurrentcar/:userId", getMyCurrentServiceCar);

router.put("/set-current-car", setMyCurrentServiceCar);
router.post("/addtocart/:userId", addToCart);
router.get("/getcart/:userId", getCart);
router.delete("/removepackagefromcart/:userId", removeFromCart);
router.get("/getcarwashlist/:userId", getCarWashesByUser);

router.post("/carwashbooking", createCarWashBooking);
router.get("/allcarwashbooking/:userId", getUserCarWashBookings);

router.post("/commonbooking/:userId", createCommonBooking);
router.post("/cardecorbooking", createCarDecorBooking);
router.get("/getcommonbooking/:userId", getcommonUserBookings);














export default router;
