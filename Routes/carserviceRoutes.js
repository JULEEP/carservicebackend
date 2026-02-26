import express from "express";
import {
  createCarService,
  getAllCarServices,
  getAllCarServicesWithoutfilter
} from "../Controller/CarserviceController.js";

const router = express.Router();

// Create Car Service
router.post("/createservice", createCarService);

// Get All Car Services
router.get("/allservices", getAllCarServices);
router.get("/getallservices", getAllCarServicesWithoutfilter);

export default router;
