import { Request, Response, NextFunction } from "express";
import Joi from "joi";

const addKosSchema = Joi.object({
  name: Joi.string().required(),
  address: Joi.string().required(),
  description: Joi.string().allow("").optional(),
  pricePerMonth: Joi.alternatives().try(
    Joi.number(),
    Joi.string().pattern(/^\d+(\.\d+)?$/)
  ).required(),
  gender: Joi.string().valid("male", "female", "all").required(),
});

const editKosSchema = Joi.object({
  name: Joi.string().optional(),
  address: Joi.string().optional(),
  description: Joi.string().allow("").optional(),
  pricePerMonth: Joi.alternatives().try(
    Joi.number(),
    Joi.string().pattern(/^\d+(\.\d+)?$/)
  ).optional(),
  gender: Joi.string().valid("male", "female", "all").optional(),
});

export const verifyAddKos = (req: Request, res: Response, next: NextFunction) => {
  const { error, value } = addKosSchema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({ status: false, message: error.details.map(d => d.message).join(", ") });
  }
  // convert numeric-string to number for downstream controllers
  if (value.pricePerMonth !== undefined) {
    (req.body as any).pricePerMonth = Number(value.pricePerMonth);
  }
  return next();
};

export const verifyEditKos = (req: Request, res: Response, next: NextFunction) => {
  const { error, value } = editKosSchema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({ status: false, message: error.details.map(d => d.message).join(", ") });
  }
  if (value.pricePerMonth !== undefined) {
    (req.body as any).pricePerMonth = Number(value.pricePerMonth);
  }
  return next();
};