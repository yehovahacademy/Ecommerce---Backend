import express from "express";
import {
    registerUser,
    loginUser,
    supabaseUserLogin
} from "../controllers/userAuthcontroller.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/supabase", supabaseUserLogin);

router.get("/me", protect, (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

export default router;


