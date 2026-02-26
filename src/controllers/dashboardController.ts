// src/controllers/dashboardController.ts
import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient({ errorFormat: "pretty" });

/**
 * DASHBOARD UTAMA
 * Owner → statistik, activity, analytics
 * Society → aktivitas sewa, histori, rekomendasi
 */
export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const role = (req as any).user.role;

    // ==========================
    // DASHBOARD UNTUK OWNER
    // ==========================
    if (role === "owner") {
      const [
        totalKos,
        totalBooking,
        activeBooking,
        pendingBooking,
        completedBooking,
        totalReview,
        averageRating,
        availableRooms,
        occupiedRooms,
        recentBookings,
        recentReviews,
        monthlyBookings,
      ] = await Promise.all([
        // Statistik utama
        prisma.kos.count({ where: { userId } }),
        prisma.book.count({ where: { kos: { userId } } }),
        prisma.book.count({ where: { kos: { userId }, status: "accept" } }),
        prisma.book.count({ where: { kos: { userId }, status: "pending" } }),
        prisma.book.count({ where: { kos: { userId }, status: "reject" } }),
        prisma.review.count({ where: { kos: { userId } } }),

        // Average rating
        prisma.review.aggregate({
          where: { kos: { userId } },
          _avg: { rating: true }
        }).then(res => res._avg.rating || 0),

        // Status kamar: available = totalKos - activeBooking
        Promise.all([
          prisma.kos.count({ where: { userId } }),
          prisma.book.count({ where: { kos: { userId }, status: "accept" } })
        ]).then(([total, active]) => total - active),
        // occupied = activeBooking
        prisma.book.count({ where: { kos: { userId }, status: "accept" } }),

        // 5 Booking terbaru
        prisma.book.findMany({
          where: { kos: { userId } },
          include: {
            user: { select: { name: true, phone: true, email: true } },
            kos: { select: { name: true, address: true } },
          },
          orderBy: { startDate: "desc" },
          take: 5,
        }),

        // 5 Review terbaru
        prisma.review.findMany({
          where: { kos: { userId } },
          include: {
            user: { select: { name: true } },
            kos: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 5,
        }),

        // Analitik 6 bulan terakhir (berdasarkan status booking)
        prisma.book.groupBy({
          by: ["status"],
          where: {
            kos: { userId },
            startDate: {
              gte: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000),
            },
          },
          _count: true,
        }),
      ]);

      return res.json({
        status: true,
        message: "Dashboard data retrieved successfully",
        data: {
          role,
          stats: {
            totalKos,
            totalBooking,
            activeBooking,
            pendingBooking,
            completedBooking,
            totalReview,
            averageRating,
            availableRooms,
            occupiedRooms,
          },
          recentActivity: {
            bookings: recentBookings,
            reviews: recentReviews,
          },
          analytics: {
            monthlyBookings,
          },
        },
      });
    }

    // ==========================
    // DASHBOARD UNTUK SOCIETY
    // ==========================
    if (role === "society") {
      const [
        activeBookings,
        bookingHistory,
        favoriteKos,
        recentReviews,
        availableKos,
        recommendedKos,
      ] = await Promise.all([
        // Kost yang sedang disewa user
        prisma.book.findMany({
          where: { userId, status: "accept" },
          include: {
            kos: {
              include: {
                kosimage: true,
                kosfacility: true,
                user: { select: { name: true, phone: true } },
              },
            },
          },
        }),

        // Riwayat Booking user
        prisma.book.findMany({
          where: { userId },
          include: {
            kos: { select: { name: true, address: true, pricePerMonth: true } },
          },
          orderBy: { startDate: "desc" },
          take: 10,
        }),

        // Kost paling sering disewa user (favorit)
        prisma.book.groupBy({
          by: ["kosId"],
          where: { userId },
          _count: true,
          orderBy: { _count: { kosId: "desc" } },
          take: 3,
        }),

        // Review terbaru yang dibuat user
        prisma.review.findMany({
          where: { userId },
          include: { kos: true },
          orderBy: { createdAt: "desc" },
          take: 5,
        }),

        // Kost yang belum disewa oleh user ini dengan status accept
        prisma.kos.findMany({
          where: {
            book: { none: { userId, status: "accept" } },
          },
          include: {
            kosimage: true,
            kosfacility: true,
            user: { select: { name: true, phone: true } },
          },
          take: 6,
        }),

        // Rekomendasi kost (berdasarkan gender & jumlah review)
        prisma.kos.findMany({
          where: {
            OR: [
              { gender: "all" },
              { gender: (req as any).user.gender || "all" },
            ],
          },
          include: {
            kosimage: true,
            kosfacility: true,
            review: true,
          },
          orderBy: { review: { _count: "desc" } },
          take: 4,
        }),
      ]);

      return res.json({
        status: true,
        message: "Society dashboard data retrieved successfully",
        data: {
          role,
          currentBookings: activeBookings,
          history: bookingHistory,
          favorites: favoriteKos,
          reviews: recentReviews,
          discover: {
            available: availableKos,
            recommended: recommendedKos,
          },
        },
      });
    }

    return res.status(400).json({
      status: false,
      message: "Invalid role",
    });
  } catch (error: any) {
    console.error("Dashboard Error:", error);
    return res.status(500).json({
      status: false,
      message: "Error retrieving dashboard data",
      error: error.message,
    });
  }
};

/**
 * KHUSUS SOCIETY: Eksplorasi semua kos
 * - Menampilkan semua kos dari database
 * - Kecuali kos yang sedang disewa (status 'accept')
 * - Tidak memandang siapa owner-nya
 */
export const getSocietyExploreKos = async (req: Request, res: Response) => {
  try {
    const kosList = await prisma.kos.findMany({
      where: {
        book: { none: { status: "accept" } },
      },
      include: {
        kosimage: true,
        kosfacility: true,
        review: {
          include: {
            user: { select: { name: true, userPicture: true } },
          },
        },
        user: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { id: "desc" },
    });

    return res.json({
      status: true,
      message: "Daftar kos untuk society berhasil diambil",
      data: kosList,
    });
  } catch (error: any) {
    console.error("Explore Kos Error:", error);
    return res.status(500).json({
      status: false,
      message: "Gagal mengambil data kos",
      error: error.message,
    });
  }
};

/**
 * KHUSUS SOCIETY: Get accepted kos IDs for review eligibility
 * - Mengembalikan array ID kos yang sudah pernah disewa dengan status 'accept'
 */
export const getAcceptedKosIds = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;

    const acceptedBookings = await prisma.book.findMany({
      where: { userId, status: "accept" },
      select: { kosId: true },
    });

    const acceptedKosIds = acceptedBookings.map(booking => booking.kosId);

    return res.json({
      status: true,
      message: "Accepted kos IDs retrieved successfully",
      data: acceptedKosIds,
    });
  } catch (error: any) {
    console.error("Get Accepted Kos IDs Error:", error);
    return res.status(500).json({
      status: false,
      message: "Gagal mengambil data kos yang diterima",
      error: error.message,
    });
  }
};
