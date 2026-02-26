// src/controllers/bookingController.ts
import { PrismaClient } from "@prisma/client";
import { Request, Response } from "express";

const prisma = new PrismaClient();

// ✅ Get Recent Bookings (untuk dashboard owner/society)
export const getRecentBookings = async (req: Request, res: Response) => {
  try {
    const { id, role } = (req as any).user; // dari JWT middleware

    let bookings;

    if (role === "owner") {
      bookings = await prisma.book.findMany({
        where: { kos: { userId: id } },
        include: { kos: true, user: true },
        orderBy: { startDate: "desc" },
        take: 5,
      });
    } else if (role === "society") {
      bookings = await prisma.book.findMany({
        where: { userId: id },
        include: { kos: true, user: true },
        orderBy: { startDate: "desc" },
        take: 5,
      });
    } else {
      return res
        .status(403)
        .json({ status: false, message: "Role tidak valid" });
    }

    return res.json({
      status: true,
      message: "Recent bookings retrieved",
      data: bookings,
    });
  } catch (error: any) {
    return res.status(500).json({
      status: false,
      message: "Error fetching bookings",
      error: error.message,
    });
  }
};

// ✅ Create Booking
export const createBooking = async (req: Request, res: Response) => {
  try {
    const { kosId } = req.params;
    const { startDate, endDate, status } = req.body;
    const { id: userId } = (req as any).user; // ambil userId dari JWT

    if (!kosId || !startDate || !endDate) {
      return res.status(400).json({
        status: false,
        message: "kosId, startDate, dan endDate wajib diisi",
      });
    }

    const bookingStatus = status || "pending";
    const validStatus = ["pending", "accept", "reject"];
    if (!validStatus.includes(bookingStatus)) {
      return res
        .status(400)
        .json({ status: false, message: "Invalid status" });
    }

    const booking = await prisma.book.create({
      data: {
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        status: bookingStatus,
        kos: { connect: { id: Number(kosId) } },
        user: { connect: { id: Number(userId) } },
      },
      include: {
        kos: {
          select: {
            id: true,
            name: true,
            address: true,
            pricePerMonth: true,
            gender: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            role: true,
            phone: true,
            userPicture: true,
          },
        },
      },
    });

    return res.json({
      status: true,
      message: "Booking created",
      data: booking,
    });
  } catch (error: any) {
    return res.status(500).json({
      status: false,
      message: "Error creating booking",
      error: error.message,
    });
  }
};

// ✅ Get All Bookings (filtered by role)
export const getAllBookings = async (req: Request, res: Response) => {
  try {
    const { id, role } = (req as any).user; // dari JWT middleware

    let bookings;

    if (role === "owner") {
      // Owner melihat booking untuk kos miliknya
      bookings = await prisma.book.findMany({
        where: { kos: { userId: id } },
        include: { kos: true, user: true },
        orderBy: { startDate: "desc" },
      });
    } else if (role === "society") {
      // Society melihat booking miliknya sendiri
      bookings = await prisma.book.findMany({
        where: { userId: id },
        include: { kos: true, user: true },
        orderBy: { startDate: "desc" },
      });
    } else {
      return res
        .status(403)
        .json({ status: false, message: "Role tidak valid" });
    }

    return res.json({
      status: true,
      message: "Bookings retrieved",
      data: bookings,
    });
  } catch (error: any) {
    return res.status(500).json({
      status: false,
      message: "Error fetching bookings",
      error: error.message,
    });
  }
};

// ✅ Get Booking by ID
export const getBookingById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const booking = await prisma.book.findUnique({
      where: { id: Number(id) },
      include: { kos: true, user: true },
    });

    if (!booking)
      return res
        .status(404)
        .json({ status: false, message: "Booking not found" });

    return res.json({
      status: true,
      message: "Booking retrieved",
      data: booking,
    });
  } catch (error: any) {
    return res.status(500).json({
      status: false,
      message: "Error fetching booking",
      error: error.message,
    });
  }
};

// ✅ Update Booking
export const updateBooking = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { startDate, endDate, status } = req.body;

    const booking = await prisma.book.update({
      where: { id: Number(id) },
      data: {
        ...(startDate && { startDate: new Date(startDate) }),
        ...(endDate && { endDate: new Date(endDate) }),
        ...(status && { status }),
      },
      include: { kos: true, user: true },
    });

    return res.json({
      status: true,
      message: "Booking updated",
      data: booking,
    });
  } catch (error: any) {
    return res.status(500).json({
      status: false,
      message: "Error updating booking",
      error: error.message,
    });
  }
};

// ✅ Delete Booking
export const deleteBooking = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const booking = await prisma.book.delete({
      where: { id: Number(id) },
    });
    return res.json({
      status: true,
      message: "Booking deleted",
      data: booking,
    });
  } catch (error: any) {
    return res.status(500).json({
      status: false,
      message: "Error deleting booking",
      error: error.message,
    });
  }
};