import { Router } from "express";
import {
  getReviews,
  getReviewsByOwner,
  getReviewsByUser,
  createReview,
  replyReview,
  updateReview,
} from "../controllers/reviewController";
import { authenticate } from "../middlewares/authMidd";
import { verifyToken, verifyRole } from "../middlewares/authorization";

const router = Router();

// untuk mengambil semua review berdasarkan kosId
router.get("/:kosId", getReviews);

// untuk mengambil semua review kos milik owner
router.get("/owner/all", authenticate, verifyToken, verifyRole(["owner"]), getReviewsByOwner);

// untuk mengambil semua review yang dibuat oleh user (society)
router.get("/user/all", authenticate, verifyToken, verifyRole(["society"]), getReviewsByUser);

// tambah review (hanya society)
router.post("/:kosId", authenticate, verifyToken, verifyRole(["society"]), createReview);

// edit review (hanya society yang membuat review)
router.put("/:reviewId", authenticate, verifyToken, verifyRole(["society"]), updateReview);

// balas review (hanya owner kos)
router.post("/reply/:reviewId", authenticate, verifyToken, verifyRole(["owner"]), replyReview);

export default router;
