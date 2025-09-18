
import express from "express";
import { generateAIReply } from "../controllers/aiController.js";
const router = express.Router();

router.post("/reply", generateAIReply);

export default router;
