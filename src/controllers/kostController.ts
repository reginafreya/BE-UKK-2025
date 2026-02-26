// src/controllers/kosController.ts
import { PrismaClient } from "@prisma/client";
import { Request, Response } from "express";

const prisma = new PrismaClient();

// Create Kos
export const createKos = async (req: Request, res: Response) => {
  try {
    const { name, address, pricePerMonth, description, gender } = req.body;
    const userId = (req as any).user?.id;

    if (!userId || !name || !address || !pricePerMonth) {
      return res.status(400).json({ status: false, message: "Field wajib diisi" });
    }

    // create kos first
    const kos = await prisma.kos.create({
      data: {
        userId: Number(userId),
        name,
        address,
        pricePerMonth: Number(pricePerMonth),
        description,
        gender,
      },
    });

    // handle uploaded files (multer.fields produces req.files as object)
    const filesObj = (req.files as any) || {};
    const collectedFiles: Express.Multer.File[] = [];

    if (Array.isArray(filesObj.pictures)) collectedFiles.push(...filesObj.pictures);
    if (Array.isArray(filesObj.picture)) collectedFiles.push(...filesObj.picture);
    if (Array.isArray(filesObj.file)) collectedFiles.push(...filesObj.file);
    // also support single file set in req.file (if any)
    if ((req as any).file) collectedFiles.push((req as any).file);

    if (collectedFiles.length > 0) {
      const dataImages = collectedFiles.map((f) => ({
        kosId: kos.id,
        file: `/kos_picture/${f.filename}`,
      }));
      // create many image records
      await prisma.kosimage.createMany({ data: dataImages });
    }

    // return kos with relations
    const result = await prisma.kos.findUnique({
      where: { id: kos.id },
      include: {
        kosimage: true,
        kosfacility: true,
      },
    });

    return res.status(201).json({
      status: true,
      message: "Kos berhasil ditambahkan",
      data: result,
    });
  } catch (error: any) {
    return res.status(500).json({ status: false, message: error.message });
  }
};

// Get All Kos
export const getAllKos = async (req: Request, res: Response) => {
  try {
    const { id: userId, role } = (req as any).user;

    let kos;
    if (role === "owner") {
      kos = await prisma.kos.findMany({
        where: { userId: Number(userId) },
        include: {
          kosimage: true,
          kosfacility: true,
          review: { include: { user: true } },
          book: true,
        },
      });
    } else if (role === "society") {
      kos = await prisma.kos.findMany({
        include: {
          kosimage: true,
          kosfacility: true,
          review: { include: { user: true } },
          book: true,
        },
      });
    } else {
      return res.status(403).json({
        status: false,
        message: "Role tidak valid",
      });
    }

    return res.json({
      status: true,
      message: "Daftar kos berhasil diambil",
      data: kos,
    });
  } catch (error: any) {
    return res.status(500).json({
      status: false,
      message: "Error fetching kos",
      error: error.message,
    });
  }
};

// Get Kos by ID
export const getKosById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { id: userId, role } = (req as any).user;

    const kos = await prisma.kos.findUnique({
      where: { id: Number(id) },
      include: {
        kosimage: true,
        kosfacility: true,
        review: { include: { user: true } },
        book: true,
      },
    });

    if (!kos) {
      return res.status(404).json({ status: false, message: "Kos tidak ditemukan" });
    }

    // Owner hanya bisa melihat kos miliknya sendiri
    if (role === "owner" && kos.userId !== Number(userId)) {
      return res.status(403).json({ status: false, message: "Akses ditolak, bukan kos milik Anda" });
    }

    // Society bisa melihat semua kos
    return res.json({
      status: true,
      message: "Detail kos berhasil diambil",
      data: kos,
    });
  } catch (error: any) {
    return res.status(500).json({
      status: false,
      message: "Error fetching kos",
      error: error.message,
    });
  }
};

// Update Kos
// Update Kos
export const updateKos = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, address, pricePerMonth, description, facilities } = req.body;

    // 1. Update data kos
    const kos = await prisma.kos.update({
      where: { id: Number(id) },
      data: {
        ...(name && { name }),
        ...(address && { address }),
        ...(pricePerMonth && { pricePerMonth: Number(pricePerMonth) }),
        ...(description && { description }),
        ...(facilities && {
          kosfacility: {
            deleteMany: {}, // hapus semua dulu
            create: facilities.map((f: string) => ({ facility: f })),
          },
        }),
      },
    });

    // 2. Tangani file baru (jika ada)
    const filesObj = (req.files as any) || {};
    const collectedFiles: Express.Multer.File[] = [];

    if (Array.isArray(filesObj.pictures)) collectedFiles.push(...filesObj.pictures);
    if (Array.isArray(filesObj.picture)) collectedFiles.push(...filesObj.picture);
    if (Array.isArray(filesObj.file)) collectedFiles.push(...filesObj.file);
    if ((req as any).file) collectedFiles.push((req as any).file);

    if (collectedFiles.length > 0) {
      // Hapus semua gambar lama
      await prisma.kosimage.deleteMany({ where: { kosId: kos.id } });

      // Simpan gambar baru
      const dataImages = collectedFiles.map((f) => ({
        kosId: kos.id,
        file: `/kos_picture/${f.filename}`,
      }));

      await prisma.kosimage.createMany({ data: dataImages });
    }

    // 3. Ambil ulang data lengkap
    const result = await prisma.kos.findUnique({
      where: { id: kos.id },
      include: { kosimage: true, kosfacility: true },
    });

    return res.json({
      status: true,
      message: "Kos berhasil diperbarui",
      data: result,
    });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({
      status: false,
      message: "Error updating kos",
      error: error.message,
    });
  }
};

// Delete Kos
export const deleteKos = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const kosId = Number(id);

    // Delete related records first to avoid foreign key constraint
    await prisma.book.deleteMany({ where: { kosId } });
    await prisma.review.deleteMany({ where: { kosId } });
    await prisma.kosfacility.deleteMany({ where: { kosId } });
    await prisma.kosimage.deleteMany({ where: { kosId } });

    // Now delete the kos
    const kos = await prisma.kos.delete({
      where: { id: kosId },
    });
    return res.json({
      status: true,
      message: "Kos berhasil dihapus",
      data: kos,
    });
  } catch (error: any) {
    return res.status(500).json({
      status: false,
      message: "Error deleting kos",
      error: error.message,
    });
  }
};

// Upload Kos Image
export const uploadKosImage = async (req: Request, res: Response) => {
  try {
    const { kosId } = req.body;
    if (!req.file) {
      return res.status(400).json({ status: false, message: "File wajib diupload" });
    }

    const image = await prisma.kosimage.create({
      data: {
        kosId: Number(kosId),
        file: `/kos_picture/${req.file.filename}`,
      },
    });

    return res.json({
      status: true,
      message: "Gambar berhasil ditambahkan",
      data: image,
    });
  } catch (error: any) {
    return res.status(500).json({ status: false, message: error.message });
  }
};

// Create Facility
export const addFacility = async (req: Request, res: Response) => {
  try {
    const { id: kosId } = req.params;
    const { facility } = req.body;

    if (!kosId || !facility) {
      return res.status(400).json({ status: false, message: "kosId dan facility wajib diisi" });
    }

    const newFacility = await prisma.kosfacility.create({
      data: {
        kosId: Number(kosId),
        facility,
      },
    });

    return res.status(201).json({
      status: true,
      message: "Fasilitas berhasil ditambahkan",
      data: newFacility,
    });
  } catch (error: any) {
    return res.status(500).json({ status: false, message: error.message });
  }
};

// Get Facilities by kosId
export const getFacilitiesByKos = async (req: Request, res: Response) => {
  try {
    const { kosId } = req.params;

    const facilities = await prisma.kosfacility.findMany({
      where: { kosId: Number(kosId) },
    });

    return res.json({ status: true, message: "Daftar facility berhasil diambil", data: facilities });
  } catch (error: any) {
    return res.status(500).json({ status: false, message: "Error fetching facilities", error: error.message });
  }
};

// Update Facility
export const updateFacility = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { facility } = req.body;

    if (!facility) {
      return res.status(400).json({ status: false, message: "facility wajib diisi" });
    }

    const updatedFacility = await prisma.kosfacility.update({
      where: { id: Number(id) },
      data: { facility },
    });

    return res.json({ status: true, message: "Facility berhasil diperbarui", data: updatedFacility });
  } catch (error: any) {
    return res.status(500).json({ status: false, message: "Error updating facility", error: error.message });
  }
};

// Delete Facility
export const deleteFacility = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const facility = await prisma.kosfacility.delete({ where: { id: Number(id) } });
    return res.json({ status: true, message: "Facility berhasil dihapus", data: facility });
  } catch (error: any) {
    return res.status(500).json({ status: false, message: "Error deleting facility", error: error.message });
  }
};