import express from 'express';
import { registerAdmin, loginAdmin, getAllUsers, updateUser, deleteUser, getAllStaff, updateStaff, deleteStaff, updateBookingStatus, updateBookingPaymentStatus, deleteBooking, getAdminProfile, updateAdminProfile, addStaffByAdmin, updateAdmin, getAllNotifications, deleteNotification, createBrand, getAllBrands, updateBrand, deleteBrand, createServiceCar, getAllServiceCars, editServiceCar, deleteServiceCar, getServiceCarsByBrand, setMaintenance, getMaintenanceStatus, createServicePlan, getAllServicePlans, updateServicePlan, deleteServicePlan, getAllServicePlanNames, createServiceName, getAllServiceNames, createSubService, getSubServices, createPackage, getPackages, createCarWash, getAllCarWashes, getCarWashById, createCardecor, getAllCardecor, createCardecorProduct, getAllCardecorProducts, getCardecorProductsByCategory, createCarRentalCategory, getAllCarRentalCategories, updateServiceName, updateCarRentalCategory, deleteCarRentalCategory, deleteServiceName, updateCarWash, deleteCarWash, updateCardecor, deleteCardecor, updateCardecorProduct, deleteCardecorProduct } from '../Controller/AdminController.js';

const router = express.Router();

// Routes
router.post('/register', registerAdmin);
router.post('/login', loginAdmin);
router.get('/allusers', getAllUsers);
// UPDATE
router.put('/updateuser/:userId', updateUser);

// DELETE
router.delete('/deleteuser/:userId', deleteUser);
// READ
router.get('/getallstaffs', getAllStaff);       // Get all staff
router.put('/updatestaff/:id', updateStaff);    // Update staff by ID
router.delete('/deletestaff/:id', deleteStaff); // Delete staff by ID
router.put('/updateadmin/:id', updateAdmin);

router.put('/statusbookings/:bookingId', updateBookingStatus);
router.put('/payment-status/:bookingId', updateBookingPaymentStatus);
router.delete('/deletebooking/:bookingId', deleteBooking);
router.get('/profileadmin/:adminId', getAdminProfile);
router.put('/updateprofile/:adminId', updateAdminProfile);
router.post('/addstaff', addStaffByAdmin);
router.get('/allnotifications', getAllNotifications);
// routes/notification.js
router.delete('/deletenotification/:notificationId', deleteNotification);


router.post("/createbrand", createBrand);

// Get all brands
router.get("/allbrands", getAllBrands);

// Update a brand by ID
router.put("/editbrand/:brandId", updateBrand);

// Delete a brand by ID
router.delete("/deletebrand/:brandId", deleteBrand);

router.post("/createservicecar", createServiceCar);
router.get("/allservicecars", getAllServiceCars);
router.put("/editservicecar/:id", editServiceCar);
router.delete("/deleteservicecar/:id", deleteServiceCar);

router.get("/allservicecarsbyfilter", getServiceCarsByBrand);


router.post("/setmaintenance", setMaintenance);

// Get current maintenance status (GET)
router.get("/maintenance-status", getMaintenanceStatus);


router.post('/createserviceplan', createServicePlan);
router.get('/allserviceplans', getAllServicePlans);
router.put('/updateserviceplan/:id', updateServicePlan);
router.delete('/deleteserviceplan/:id', deleteServicePlan);
router.get('/allserviceplansnames', getAllServicePlanNames);
router.post('/createservicename', createServiceName);
router.put('/updateservicename/:serviceNameId', updateServiceName);
router.delete('/deleteservicename/:serviceNameId', deleteServiceName);
router.get('/allservicenames', getAllServiceNames);

router.post('/createsubservicename', createSubService);
router.get('/getsubservices/:userId', getSubServices);
router.post('/createpackage', createPackage);
router.get('/getpackage', getPackages);

router.post('/createcarwash', createCarWash);
router.get('/getcarwashes', getAllCarWashes);
router.get('/getsinglecarwash/:carWashId', getCarWashById);
router.put("/updatecarwash/:carWashId", updateCarWash);
router.delete("/deletecarwash/:carWashId", deleteCarWash);

router.post('/createcardecor', createCardecor);
router.get('/getcardecorscat', getAllCardecor);
router.put("/updatecardecor/:cardecorId", updateCardecor);
router.delete("/deletecardecor/:cardecorId", deleteCardecor);


router.post('/createcardecorproduct', createCardecorProduct);
router.get('/getcardecorproducts', getAllCardecorProducts);
router.put("/updatecardecorproduct/:productId", updateCardecorProduct);
router.delete("/deletecardecorproduct/:productId", deleteCardecorProduct);
router.get('/getcardecorproductbycat', getCardecorProductsByCategory);

router.post("/createcarrentalcat", createCarRentalCategory);
router.get("/allcarrentalcats", getAllCarRentalCategories);
router.put("/updatecategory/:categoryId", updateCarRentalCategory);    // Update
router.delete("/deletecategory/:categoryId", deleteCarRentalCategory); // Delete




export default router;
