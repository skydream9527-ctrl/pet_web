const Joi = require('joi');

const registerSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': '请输入有效的邮箱地址',
    'string.empty': '邮箱不能为空',
    'any.required': '邮箱是必填项',
  }),
  password: Joi.string().min(6).max(32).required().messages({
    'string.min': '密码长度不能少于6个字符',
    'string.max': '密码长度不能超过32个字符',
    'string.empty': '密码不能为空',
    'any.required': '密码是必填项',
  }),
  nickname: Joi.string().min(2).max(50).required().messages({
    'string.min': '昵称长度不能少于2个字符',
    'string.max': '昵称长度不能超过50个字符',
    'string.empty': '昵称不能为空',
    'any.required': '昵称是必填项',
  }),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': '请输入有效的邮箱地址',
    'string.empty': '邮箱不能为空',
    'any.required': '邮箱是必填项',
  }),
  password: Joi.string().required().messages({
    'string.empty': '密码不能为空',
    'any.required': '密码是必填项',
  }),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': '请输入有效的邮箱地址',
    'string.empty': '邮箱不能为空',
    'any.required': '邮箱是必填项',
  }),
});

const resetPasswordSchema = Joi.object({
  token: Joi.string().required().messages({
    'string.empty': '令牌不能为空',
    'any.required': '令牌是必填项',
  }),
  password: Joi.string().min(6).max(32).required().messages({
    'string.min': '密码长度不能少于6个字符',
    'string.max': '密码长度不能超过32个字符',
    'string.empty': '密码不能为空',
    'any.required': '密码是必填项',
  }),
});

const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required().messages({
    'string.empty': 'refreshToken 不能为空',
    'any.required': 'refreshToken 是必填项',
  }),
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  refreshTokenSchema,
};
