import { Request } from "express";
import multer from "multer";
import fs from "fs";
import path from "path";

// ✅ Pastikan folder upload berada di luar src
const uploadFolder = path.resolve(process.cwd(), "public", "kos_picture");

// Buat folder jika belum ada
if (!fs.existsSync(uploadFolder)) {
  fs.mkdirSync(uploadFolder, { recursive: true });
}

// Konfigurasi storage
const storage = multer.diskStorage({
  destination: (
    request: Request,
    file: Express.Multer.File,
    cb: (error: Error | null, destination: string) => void
  ) => {
    cb(null, uploadFolder);
  },
  filename: (
    request: Request,
    file: Express.Multer.File,
    cb: (error: Error | null, filename: string) => void
  ) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

// Batas ukuran file: 2MB
const uploadKosImage = multer({
  storage,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB
  },
});

export default uploadKosImage;

// import { Request } from "express";
// import multer from "multer";
// import fs from "fs";
// import path from "path";

// // Folder tujuan upload
// const uploadFolder = path.join(__dirname, "../public/kos_picture");

// // Pastikan folder tujuan ada
// if (!fs.existsSync(uploadFolder)) {
//   fs.mkdirSync(uploadFolder, { recursive: true });
// }

// // Konfigurasi storage
// const storage = multer.diskStorage({
//   destination: (
//     request: Request,
//     file: Express.Multer.File,
//     cb: (error: Error | null, destination: string) => void
//   ) => {
//     cb(null, uploadFolder);
//   },
//   filename: (
//     request: Request,
//     file: Express.Multer.File,
//     cb: (error: Error | null, filename: string) => void
//   ) => {
//     const uniqueName = `${Date.now()}-${file.originalname}`;
//     cb(null, uniqueName);
//   },
// });

// // Batas ukuran file: 2MB
// const uploadKosImage = multer({
//   storage,
//   limits: {
//     fileSize: 2 * 1024 * 1024, // 2MB
//   },
// });

// export default uploadKosImage;
