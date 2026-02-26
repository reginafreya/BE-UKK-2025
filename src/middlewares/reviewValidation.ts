import Joi from "joi";

export const createReviewSchema = Joi.object({
  comment: Joi.string().required().messages({
    "string.empty": "Comment tidak boleh kosong",
  }),
  rating: Joi.number().integer().min(1).max(5).required().messages({
    "number.base": "Rating harus berupa angka",
    "number.min": "Rating minimal 1",
    "number.max": "Rating maksimal 5",
    "any.required": "Rating wajib diisi",
  }),
});

export const replyReviewSchema = Joi.object({
  reply: Joi.string().required().messages({
    "string.empty": "Reply tidak boleh kosong",
  }),
});