import { Request, Response, NextFunction } from "express";
import Joi from "joi";

// Schema untuk tambah booking baru
const addBookingSchema = Joi.object({
  startDate: Joi.date().iso().required().label("startDate must be a valid date"),
  endDate: Joi.date().iso().required().label("endDate must be a valid date"),
  status: Joi.string().valid("pending", "accept", "reject").optional(),
  kos: Joi.optional(), // jika pakai include prisma
  user: Joi.optional(),
});

// Middleware validasi tambah booking
export const verifyAddBooking = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { error } = addBookingSchema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({
      status: false,
      message: error.details.map((d) => d.message).join(", "),
    });
  }
  next();
};

// Schema untuk ubah status booking
const updateStatusSchema = Joi.object({
  status: Joi.string()
    .valid("pending", "accept", "reject")
    .required(),
  user: Joi.optional(),
});

// Middleware validasi ubah status
export const verifyUpdateBookingStatus = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { error } = updateStatusSchema.validate(req.body, {
    abortEarly: false,
  });
  if (error) {
    return res.status(400).json({
      status: false,
      message: error.details.map((d) => d.message).join(", "),
    });
  }
  next();
};
