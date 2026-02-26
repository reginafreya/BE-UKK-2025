import { Request } from "express";

export interface AuthRequest extends Request {
  user?: any; // bisa ganti `any` dengan tipe user yang lebih spesifik
}