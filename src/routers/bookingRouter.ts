import express from "express";
import { getAllBookings, createBooking, updateBooking, deleteBooking } from "../controllers/bookingController";
import {
  verifyAddBooking,
  verifyUpdateBookingStatus,
} from "../middlewares/bookingValidation";
import { verifyRole, verifyToken } from "../middlewares/authorization";
import { authenticate } from "../middlewares/authMidd";
import { getRecentBookings } from "../controllers/bookingController";
import { getAcceptedKosIds } from "../controllers/dashboardController";

const router = express.Router();

router.get("/", [verifyToken, verifyRole(["owner","society"])], getAllBookings);
router.post("/:kosId",[verifyToken, verifyRole(["society"])], verifyAddBooking, createBooking);
router.put("/:id/status",verifyToken, verifyRole(["owner"]), verifyUpdateBookingStatus, updateBooking);
router.delete("/:id",verifyToken, verifyRole(["society"]), deleteBooking);

// Route untuk mendapatkan accepted kos IDs (khusus society)
router.get("/accepted-kos-ids", verifyToken, verifyRole(["society"]), getAcceptedKosIds);

// router.get("/recent-bookings", verifyToken, verifyRole(["owner","society"]), getRecentBookings);

export default router;
