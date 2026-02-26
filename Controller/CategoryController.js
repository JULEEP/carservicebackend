import Category from "../Models/Category.js";
import cloudinary from "../config/cloudinary.js";
import fs from "fs";

// CREATE CATEGORY
export const createCategory = async (req, res) => {
  try {
    const { categoryName } = req.body;

    // Parse subcategories (names only)
    let subCategories = [];
    if (req.body.subCategories) {
      subCategories = JSON.parse(req.body.subCategories);
    }

    let categoryImageUrl = "";

    // ------------ 1️⃣ Upload Category Image Only ------------
    if (req.files && req.files.categoryImage) {
      const file = req.files.categoryImage;

      const upload = await cloudinary.uploader.upload(file.tempFilePath, {
        folder: "categories",
      });

      categoryImageUrl = upload.secure_url;

      // Remove temp file
      fs.unlinkSync(file.tempFilePath);
    }

    // ------------ 2️⃣ Save to Database ------------
    const newCategory = new Category({
      categoryName,
      categoryImage: categoryImageUrl,
      subCategories, // only names, no images
    });

    await newCategory.save();

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: newCategory,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create category",
      error: error.message,
    });
  }
};
// GET ALL CATEGORIES
export const getAllCategories = async (req, res) => {
  try {
    const categories = await Category.find();

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
      error: error.message,
    });
  }
};



// GET SUBCATEGORIES (by categoryId or categoryName)
export const getSubCategories = async (req, res) => {
  try {
    const { categoryId, categoryName } = req.query;

    let category;

    // 1️⃣ If categoryId is provided
    if (categoryId) {
      category = await Category.findById(categoryId);
    }
    // 2️⃣ If categoryName is provided
    else if (categoryName) {
      category = await Category.findOne({ categoryName: categoryName });
    }

    // If no category found
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    // Return subcategories only
    res.status(200).json({
      success: true,
      categoryName: category.categoryName,
      subCategories: category.subCategories,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch subcategories",
      error: error.message,
    });
  }
};

