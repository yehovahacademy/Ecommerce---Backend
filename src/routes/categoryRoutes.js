import express from "express";

import {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";

import { protect } from "../middleware/authMiddleware.js";
import { requirePermission } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/", requirePermission("categories:read"), getAllCategories);
router.post("/", requirePermission("categories:write"), createCategory);
router.patch("/:id", requirePermission("categories:write"), updateCategory);
router.delete("/:id", requirePermission("categories:write"), deleteCategory);

export default router;