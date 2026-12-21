
import express from "express";
import {
  createProduct,
  getAllProducts,
  getProductsById,
  updateProduct,
  deleteProduct,
  getAdminProducts,
  getExternalProducts
} from "../controllers/productController.js";

import { protect } from "../middleware/authMiddleware.js";
import { requirePermission } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.post("/", protect, requirePermission("products:write"), createProduct);

// External products — Fake Store API
router.get("/external", getExternalProducts);

// Existing database products
router.get("/", getAllProducts);
router.get("/admin-list", protect, requirePermission("products:read"), getAdminProducts);

router.get("/:id", getProductsById);

router.patch("/:id", protect, requirePermission("products:write"), updateProduct);

router.delete("/:id", protect, requirePermission("products:write"), deleteProduct);

export default router;
