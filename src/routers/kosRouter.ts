import express from "express";
import {
  getAllKos,
  getKosById,
  createKos,
  updateKos,
  deleteKos,
  uploadKosImage,
  addFacility,
  getFacilitiesByKos,
  updateFacility,
  deleteFacility,
} from "../controllers/kostController";
import { verifyAddKos, verifyEditKos } from "../middlewares/verifyKos";
import { verifyToken, verifyRole } from "../middlewares/authorization";
import uploadKostImage from "../middlewares/uploadKosImage";

const router = express.Router();

router.get("/my-kos", verifyToken, getAllKos);

router.get("/", [verifyToken, verifyRole(["owner","society"])], getAllKos);
router.get("/:id", [verifyToken, verifyRole(["owner","society"])], getKosById);
router.post("/", [verifyToken, verifyRole(["owner"])], uploadKostImage.single("picture"), verifyAddKos, createKos);
router.put("/:id", [verifyToken, verifyRole(["owner"])], uploadKostImage.single("picture"), verifyEditKos, updateKos);
router.delete("/:id", [verifyToken, verifyRole(["owner"])], deleteKos);
router.put("/:id/picture", [verifyToken, verifyRole(["owner"])], uploadKostImage.single("picture"), uploadKosImage);

// Facility endpoints
router.post("/facility/:id", [verifyToken, verifyRole(["owner"])], addFacility); // tambah fasilitas ke kost
router.get("/:kosId/facility", [verifyToken, verifyRole(["owner","society"])], getFacilitiesByKos); // get fasilitas by kosId
router.put("/facility/:id", [verifyToken, verifyRole(["owner"])], updateFacility); // update fasilitas
router.delete("/facility/:id", [verifyToken, verifyRole(["owner"])], deleteFacility); // hapus fasilitas

export default router;
