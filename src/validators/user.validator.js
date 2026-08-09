const Joi = require('joi');

const updateProfileSchema = Joi.object({
  nickname: Joi.string().min(2).max(50).optional().messages({
    'string.min': '昵称长度不能少于2个字符',
    'string.max': '昵称长度不能超过50个字符',
  }),
  avatar: Joi.string().uri().optional().messages({
    'string.uri': '请输入有效的头像链接',
  }),
}).unknown(false);

const updatePasswordSchema = Joi.object({
  oldPassword: Joi.string().required().messages({
    'string.empty': '原密码不能为空',
    'any.required': '原密码是必填项',
  }),
  newPassword: Joi.string().min(6).max(32).required().messages({
    'string.min': '新密码长度不能少于6个字符',
    'string.max': '新密码长度不能超过32个字符',
    'string.empty': '新密码不能为空',
    'any.required': '新密码是必填项',
  }),
});

const addressSchema = Joi.object({
  name: Joi.string().max(50).required().messages({
    'string.empty': '收货人不能为空',
    'any.required': '收货人是必填项',
  }),
  phone: Joi.string()
    .pattern(/^1[3-9]\d{9}$/)
    .required()
    .messages({
      'string.pattern.base': '请输入有效的手机号码',
      'string.empty': '手机号不能为空',
      'any.required': '手机号是必填项',
    }),
  province: Joi.string().max(50).required().messages({
    'string.empty': '省份不能为空',
    'any.required': '省份是必填项',
  }),
  city: Joi.string().max(50).required().messages({
    'string.empty': '城市不能为空',
    'any.required': '城市是必填项',
  }),
  district: Joi.string().max(50).required().messages({
    'string.empty': '区县不能为空',
    'any.required': '区县是必填项',
  }),
  address: Joi.string().max(255).required().messages({
    'string.empty': '详细地址不能为空',
    'any.required': '详细地址是必填项',
  }),
  isDefault: Joi.boolean().optional(),
});

module.exports = {
  updateProfileSchema,
  updatePasswordSchema,
  addressSchema,
};
