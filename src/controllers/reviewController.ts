// src/controllers/reviewController.ts
import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { createReviewSchema, replyReviewSchema } from "../middlewares/reviewValidation";

const prisma = new PrismaClient();

// Ambil semua review untuk kos tertentu
export const getReviews = async (req: Request, res: Response) => {
  try {
    const { kosId } = req.params;

    const reviews = await prisma.review.findMany({
      where: { kosId: Number(kosId) },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            userPicture: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Hitung rata-rata rating
    const totalReviews = reviews.length;
    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = totalReviews > 0 ? totalRating / totalReviews : 0;

    return res.json({
      status: true,
      message: "Daftar review berhasil diambil",
      data: reviews,
      stats: {
        totalReviews,
        averageRating: Math.round(averageRating * 10) / 10, // Round to 1 decimal
      }
    });
  } catch (error: any) {
    console.error("Error getReviews:", error);
    return res.status(500).json({ status: false, message: "Gagal mengambil review", error: error.message });
  }
};

// Ambil semua review untuk kos milik owner
export const getReviewsByOwner = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;

    const reviews = await prisma.review.findMany({
      where: {
        kos: {
          userId: Number(userId)
        }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            userPicture: true,
          },
        },
        kos: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({
      status: true,
      message: "Daftar review berhasil diambil",
      data: reviews,
    });
  } catch (error: any) {
    console.error("Error getReviewsByOwner:", error);
    return res.status(500).json({ status: false, message: "Gagal mengambil review", error: error.message });
  }
};

// Ambil semua review yang dibuat oleh user (society)
export const getReviewsByUser = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;

    const reviews = await prisma.review.findMany({
      where: { userId: Number(userId) },
      include: {
        kos: {
          select: {
            id: true,
            name: true,
            address: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({
      status: true,
      message: "Daftar review berhasil diambil",
      data: reviews,
    });
  } catch (error: any) {
    console.error("Error getReviewsByUser:", error);
    return res.status(500).json({ status: false, message: "Gagal mengambil review", error: error.message });
  }
};

// Tambah review baru
export const createReview = async (req: Request, res: Response) => {
  try {
    const { kosId } = req.params;
    const { comment, rating } = req.body;
    const userId = (req as any).user?.id; // dari middleware authenticate

    // Validasi body
    const { error } = createReviewSchema.validate({ comment, rating });
    if (error) {
      return res.status(400).json({ status: false, message: error.details[0].message });
    }

    // Cek apakah user memiliki booking dengan status "accept" untuk kos ini
    const acceptedBooking = await prisma.book.findFirst({
      where: {
        userId: Number(userId),
        kosId: Number(kosId),
        status: "accept",
      },
    });

    if (!acceptedBooking) {
      return res.status(403).json({
        status: false,
        message: "Anda hanya bisa memberikan review untuk kost yang sudah dipesan dengan status diterima",
      });
    }

    // Buat review
    const newReview = await prisma.review.create({
      data: {
        kosId: Number(kosId),
        userId: Number(userId),
        comment,
        rating: rating ? Number(rating) : 5, // default 5 bintang
      },
    });

    return res.status(201).json({ status: true, message: "Review berhasil ditambahkan", data: newReview });
  } catch (error: any) {
    console.error("Error createReview:", error);
    return res.status(500).json({ status: false, message: "Gagal menambah review", error: error.message });
  }
};

// Balas review → hanya owner kos yang bisa
export const replyReview = async (req: Request, res: Response) => {
  try {
    const { reviewId } = req.params;
    const { reply } = req.body;
    const userId = (req as any).user?.id;

    // Validasi input
    const { error } = replyReviewSchema.validate({ reply });
    if (error) {
      return res.status(400).json({ status: false, message: error.details[0].message });
    }

    // Cari review
    const review = await prisma.review.findUnique({ where: { id: Number(reviewId) } });
    if (!review) {
      return res.status(404).json({ status: false, message: "Review tidak ditemukan" });
    }

    // Pastikan user adalah owner kos terkait
    const kos = await prisma.kos.findUnique({ where: { id: Number(review.kosId) } });
    if (!kos || kos.userId !== Number(userId)) {
      return res.status(403).json({ status: false, message: "Hanya pemilik kos yang bisa membalas review" });
    }

    // Update reply
    const updatedReview = await prisma.review.update({
      where: { id: Number(reviewId) },
      data: { reply },
    });

    return res.json({ status: true, message: "Balasan berhasil ditambahkan", data: updatedReview });
  } catch (error: any) {
    console.error("Error replyReview:", error);
    return res.status(500).json({ status: false, message: "Gagal membalas review", error: error.message });
  }
};

// Edit review → hanya society yang membuat review dan belum ada balasan
export const updateReview = async (req: Request, res: Response) => {
  try {
    const { reviewId } = req.params;
    const { comment, rating } = req.body;
    const userId = (req as any).user?.id;

    // Validasi body
    const { error } = createReviewSchema.validate({ comment, rating });
    if (error) {
      return res.status(400).json({ status: false, message: error.details[0].message });
    }

    // Cari review
    const review = await prisma.review.findUnique({ where: { id: Number(reviewId) } });
    if (!review) {
      return res.status(404).json({ status: false, message: "Review tidak ditemukan" });
    }

    // Pastikan user adalah pembuat review
    if (review.userId !== Number(userId)) {
      return res.status(403).json({ status: false, message: "Anda hanya bisa mengedit review Anda sendiri" });
    }

    // Pastikan belum ada balasan dari owner
    if (review.reply) {
      return res.status(403).json({ status: false, message: "Review yang sudah dibalas tidak bisa diedit" });
    }

    // Update review
    const updatedReview = await prisma.review.update({
      where: { id: Number(reviewId) },
      data: {
        comment,
        rating: rating ? Number(rating) : review.rating,
        updatedAt: new Date(),
      },
    });

    return res.json({ status: true, message: "Review berhasil diperbarui", data: updatedReview });
  } catch (error: any) {
    console.error("Error updateReview:", error);
    return res.status(500).json({ status: false, message: "Gagal memperbarui review", error: error.message });
  }
};
