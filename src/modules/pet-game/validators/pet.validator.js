const Joi = require('joi');

const adoptSchema = Joi.object({
  speciesId: Joi.number().integer().positive().required().messages({
    'any.required': '物种 ID 是必填项',
  }),
  name: Joi.string().min(1).max(20).required().messages({
    'string.empty': '宠物昵称不能为空',
    'any.required': '宠物昵称是必填项',
  }),
  appearance: Joi.object({
    color: Joi.string().optional(),
    headAccessory: Joi.string().optional(),
    bodyAccessory: Joi.string().optional(),
  }).default({}),
  petId: Joi.number().integer().positive().optional().messages({
    'any.required': '主宠物 ID（用于扣金币）',
  }),
}).unknown(false);

const updateAppearanceSchema = Joi.object({
  appearance: Joi.object({
    color: Joi.string().optional(),
    headAccessory: Joi.string().optional(),
    bodyAccessory: Joi.string().optional(),
  }).required(),
  // 装饰品 productId（若使用装饰品则需消耗库存）
  accessoryProductId: Joi.number().integer().positive().optional(),
}).unknown(false);

const feedSchema = Joi.object({
  productId: Joi.number().integer().positive().required().messages({
    'any.required': '请指定食物商品 ID',
  }),
}).unknown(false);

const playSchema = Joi.object({
  productId: Joi.number().integer().positive().required().messages({
    'any.required': '请指定玩具商品 ID',
  }),
}).unknown(false);

const assignTaskSchema = Joi.object({
  taskId: Joi.number().integer().positive().required().messages({
    'any.required': '请指定任务 ID',
  }),
}).unknown(false);

const setMainPetSchema = Joi.object({
  petId: Joi.number().integer().positive().required(),
}).unknown(false);

module.exports = {
  adoptSchema,
  updateAppearanceSchema,
  feedSchema,
  playSchema,
  assignTaskSchema,
  setMainPetSchema,
};
