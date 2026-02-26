import express from "express";
import {
  registerUser,
  loginUser,
  getMyProfile,
  updateMyProfile,
  updateMyPassword,
  deleteMyAccount,
  getMyTenants,
  getOwnerAndOtherKos,
} from "../controllers/userController";
import { authenticate } from "../middlewares/authMidd";
import uploadUserImage from "../middlewares/uploadUserImage";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);

// hanya user login
router.get("/me", authenticate, getMyProfile);
router.put("/me", authenticate, uploadUserImage.single("picture"), updateMyProfile);
router.put("/me/password", authenticate, updateMyPassword);
router.delete("/me", authenticate, deleteMyAccount);

// khusus owner
router.get("/my-tenants", authenticate, getMyTenants);

// khusus society
router.get("/owner-info", authenticate, getOwnerAndOtherKos);

export default router;


// import { Router } from "express";
// import {
//   registerUser,
//   loginUser,
//   getAllUsers,
//   getUserById,
//   updateUser,
//   deleteUser,
// } from "../controllers/userController";
// import {
//   verifyAddUser,
//   verifyEditUser,
//   verifyAuthentication,
// } from "../middlewares/userValidation";
// import { getDashboardStats } from "../controllers/dashboardController";
// import { authenticate } from "../middlewares/authMidd";


// const router = Router();

// // Register → wajib validasi addUser
// router.post("/register", verifyAddUser, registerUser);

// // Login → wajib validasi autentikasi
// router.post("/login", verifyAuthentication, loginUser);

// router.get("/", getAllUsers);
// router.get("/:id", getUserById);
// router.put("/:id", verifyEditUser, updateUser);
// router.delete("/:id", deleteUser);

// router.get("/stats", authenticate, getDashboardStats);

// export default router;
