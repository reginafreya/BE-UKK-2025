import { Request, Response, NextFunction } from "express";
import Joi from "joi";

/**
 * 📌 Schema saat menambah user baru
 */
const addUserSchema = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  confirmPassword: Joi.any().valid(Joi.ref("password")).required().messages({
    "any.only": "Password dan konfirmasi password harus sama",
  }),
  phone: Joi.string().pattern(/^[0-9]+$/).optional().allow(""),
  role: Joi.string().valid("owner", "society").optional(),
  profile_picture: Joi.string().uri().optional(),
});

/**
 * 📌 Schema saat mengedit user
 */
const editUserSchema = Joi.object({
  name: Joi.string().optional(),
  email: Joi.string().email().optional(),
  password: Joi.string().min(6).optional(),
  phone: Joi.string().pattern(/^[0-9]+$/).optional().allow(""),
  role: Joi.string().valid("owner", "society").optional(),
  profile_picture: Joi.string().uri().optional(),
});

/**
 * Middleware verifikasi tambah user
 */
export const verifyAddUser = (request: Request, response: Response, next: NextFunction) => {
  const { error, value } = addUserSchema.validate(request.body, { abortEarly: false });
  if (error) {
    return response.status(400).json({ status: false, message: error.details.map(d => d.message).join(", ") });
  }
  // remove confirmPassword before controller
  delete (request.body as any).confirmPassword;
  return next();
};

/**
 * Middleware verifikasi edit user
 */
export const verifyEditUser = (request: Request, response: Response, next: NextFunction) => {
  const { error, value } = editUserSchema.validate(request.body, { abortEarly: false });
  if (error) {
    return response.status(400).json({ status: false, message: error.details.map(d => d.message).join(", ") });
  }
  return next();
};

/**
 * Middleware verifikasi autentikasi login
 */
export const verifyAuthentication = (request: Request, response: Response, next: NextFunction) => {
  // placeholder — pastikan middleware autentikasi lain menangani token
  return next();
};