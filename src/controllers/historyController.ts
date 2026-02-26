import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Get bookings for authenticated user (society)
 */
export const getBookingsForUser = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ status: false, message: "Unauthorized" });

    const bookings = await prisma.book.findMany({
      where: { userId: Number(userId) },
      include: { kos: true, user: true },
      orderBy: { id: "desc" },
    });

    return res.json({ status: true, data: bookings });
  } catch (error: any) {
    return res.status(500).json({ status: false, message: error.message });
  }
};

/**
 * Get bookings for owner (tenants who booked owner's kos)
 */
export const getBookingsForOwner = async (req: Request, res: Response) => {
  try {
    const ownerId = (req as any).user?.id;
    if (!ownerId) return res.status(401).json({ status: false, message: "Unauthorized" });

    const { startDate, endDate, month, year } = req.query;

    let whereClause: any = {
      kos: { userId: Number(ownerId) }
    };

    // Filter by date range
    if (startDate && endDate) {
      whereClause.startDate = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }

    // Filter by month and year
    if (month && year) {
      const startOfMonth = new Date(Number(year), Number(month) - 1, 1);
      const endOfMonth = new Date(Number(year), Number(month), 0);
      whereClause.startDate = {
        gte: startOfMonth,
        lte: endOfMonth
      };
    }

    const bookings = await prisma.book.findMany({
      where: whereClause,
      include: { user: true, kos: true },
      orderBy: { id: "desc" },
    });

    return res.json({ status: true, data: bookings });
  } catch (error: any) {
    return res.status(500).json({ status: false, message: error.message });
  }
};

/**
 * Accept a booking (owner)
 */
export const acceptBooking = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const ownerId = (req as any).user?.id;

    const booking = await prisma.book.findUnique({ where: { id }, include: { kos: true } });
    if (!booking) return res.status(404).json({ status: false, message: "Booking not found" });
    if (booking.kos.userId !== Number(ownerId)) return res.status(403).json({ status: false, message: "Access denied" });

    const updated = await prisma.book.update({ where: { id }, data: { status: "accept" } });
    return res.json({ status: true, data: updated });
  } catch (error: any) {
    return res.status(500).json({ status: false, message: error.message });
  }
};

/**
 * Decline a booking (owner)
 */
export const declineBooking = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const ownerId = (req as any).user?.id;

    const booking = await prisma.book.findUnique({ where: { id }, include: { kos: true } });
    if (!booking) return res.status(404).json({ status: false, message: "Booking not found" });
    if (booking.kos.userId !== Number(ownerId)) return res.status(403).json({ status: false, message: "Access denied" });

    const updated = await prisma.book.update({ where: { id }, data: { status: "reject" } });
    return res.json({ status: true, data: updated });
  } catch (error: any) {
    return res.status(500).json({ status: false, message: error.message });
  }
};

/**
 * Return receipt data (JSON) instead of PDF
 * - owner can fetch receipts for bookings on their kos
 * - society can fetch their own booking receipt
 */
export const getReceipt = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const authUser = (req as any).user;
    if (!authUser) return res.status(401).json({ status: false, message: "Unauthorized" });

    const booking = await prisma.book.findUnique({
      where: { id },
      include: { kos: true, user: true },
    });
    if (!booking) return res.status(404).json({ status: false, message: "Booking not found" });

    // access control
    if (authUser.role === "owner" && booking.kos.userId !== Number(authUser.id)) {
      return res.status(403).json({ status: false, message: "Access denied" });
    }
    if (authUser.role === "society" && booking.userId !== Number(authUser.id)) {
      return res.status(403).json({ status: false, message: "Access denied" });
    }

    // simple receipt object
    const receipt = {
      bookingId: booking.id,
      kos: {
        id: booking.kos.id,
        name: booking.kos.name,
        address: booking.kos.address,
        pricePerMonth: booking.kos.pricePerMonth,
      },
      tenant: {
        id: booking.user.id,
        name: booking.user.name,
        email: booking.user.email,
        phone: booking.user.phone,
      },
      status: booking.status,
      startDate: (booking as any).startDate || null,
      endDate: (booking as any).endDate || null,
    };

    return res.json({ status: true, data: receipt });
  } catch (error: any) {
    return res.status(500).json({ status: false, message: error.message });
  }
};
