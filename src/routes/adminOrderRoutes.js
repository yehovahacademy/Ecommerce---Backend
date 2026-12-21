import express from "express";
import {
    getAllOrders,
    getOrderById,
    updateOrderStatus
} from "../controllers/adminOrderController.js";

import { requirePermission } from "../middleware/roleMiddleware.js";
import {protect} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use("/orders", protect);

router.get("/orders", requirePermission("orders:read"), getAllOrders);
router.get("/orders/:orderId", requirePermission("orders:read"), getOrderById);
router.patch("/orders/:orderId/status", requirePermission("orders:write"), updateOrderStatus);

export default router;