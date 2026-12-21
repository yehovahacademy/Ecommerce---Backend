
import express from "express";
import { getAllCustomers } from "../controllers/getAllController.js";
import {protect} from "../middleware/authMiddleware.js";
import { requirePermission } from "../middleware/roleMiddleware.js";

const router =  express.Router()


router.get("/customers", protect, requirePermission("customers:read"), getAllCustomers);

export default router