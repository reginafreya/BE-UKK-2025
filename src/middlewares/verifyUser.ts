import { NextFunction, Request, Response } from "express";
import Joi from "joi";

const addUserSchema = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(5).required(), 
  phone: Joi.string().required(),
  role: Joi.string().valid("owner", "society").required()
});

const editUserSchema = Joi.object({
  name: Joi.string().optional(),
  email: Joi.string().email().optional(),
  password: Joi.string().min(6).optional(),
  phone: Joi.string().optional(),
  role: Joi.string().valid("owner", "society").optional()
});

export const verifyAddUser = (request: Request, response: Response, next: NextFunction) => {
  const { error } = addUserSchema.validate(request.body, { abortEarly: false });

  if (error) {
    return response.status(400).json({
      status: false,
      message: error.details.map(it => it.message).join(", ")
    });
  }
  return next();
};

export const verifyEditUser = (request: Request, response: Response, next: NextFunction) => {
  const { error } = editUserSchema.validate(request.body, { abortEarly: false });

  if (error) {
    return response.status(400).json({
      status: false,
      message: error.details.map(it => it.message).join(", ")
    });
  }
  return next();
};
