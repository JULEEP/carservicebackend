import express from "express";
import {
  createCategory,
  getAllCategories,
  getSubCategories,
} from "../Controller/CategoryController.js";

const router = express.Router();

// CREATE CATEGORY (with images)
router.post("/createcategory", createCategory);

// GET ALL CATEGORIES
router.get("/allcategories", getAllCategories);
router.get("/subcategories", getSubCategories);

export default router;
