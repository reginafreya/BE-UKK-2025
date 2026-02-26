import { Router } from "express";
import {
  getBookingsForUser,
  getBookingsForOwner,
  acceptBooking,
  declineBooking,
  getReceipt,
} from "../controllers/historyController";
import { verifyToken, verifyRole } from "../middlewares/authorization";

const router = Router();

// Society: daftar booking milik user (tenant)
router.get("/user", verifyToken, verifyRole(["society"]), getBookingsForUser);

// Owner: daftar booking untuk kos milik owner
router.get("/owner", verifyToken, verifyRole(["owner"]), getBookingsForOwner);

// Owner actions: terima / tolak booking
router.put("/:id/accept", verifyToken, verifyRole(["owner"]), acceptBooking);
router.put("/:id/decline", verifyToken, verifyRole(["owner"]), declineBooking);

// Download receipt (owner or society who made the booking)
router.get("/:id/receipt", verifyToken, verifyRole(["owner", "society"]), getReceipt);

export default router;