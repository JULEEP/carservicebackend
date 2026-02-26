import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    categoryName: { type: String, },
    categoryImage: { type: String },
   subCategories: [
  {
    name: { type: String }
  }
],
  },
  { timestamps: true }
);

const Category = mongoose.model("Category", categorySchema);
export default Category;
