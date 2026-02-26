import { Request } from "express";
import multer from "multer";
import fs from "fs";
import path from "path";

// ✅ Folder upload di luar src, bukan di dalam
const uploadFolder = path.resolve(process.cwd(), "public", "user_picture");

// Buat folder kalau belum ada
if (!fs.existsSync(uploadFolder)) {
  fs.mkdirSync(uploadFolder, { recursive: true });
}

// Konfigurasi penyimpanan multer
const storage = multer.diskStorage({
  destination: (
    req: Request,
    file: Express.Multer.File,
    cb: (error: Error | null, destination: string) => void
  ) => {
    cb(null, uploadFolder);
  },
  filename: (
    req: Request,
    file: Express.Multer.File,
    cb: (error: Error | null, filename: string) => void
  ) => {
    const uniqueName = `${Date.now()}-${file.originalname.replace(/\s+/g, "")}`;
    cb(null, uniqueName);
  },
});

// Batas ukuran file = 2 MB
const uploadUserImage = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
});

export default uploadUserImage;
