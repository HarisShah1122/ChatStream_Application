
import express from "express";
import { registerUser, authUser, allUsers, getUserProfile } from "../controllers/userControllers.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/").post(registerUser).get(protect, allUsers);
router.post("/login", authUser);
router.get("/profile", protect, getUserProfile);

export default router;
