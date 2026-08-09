const Joi = require('joi');

const createProductSchema = Joi.object({
  name: Joi.string().min(1).max(100).required().messages({
    'string.empty': '商品名称不能为空',
    'any.required': '商品名称是必填项',
  }),
  subtitle: Joi.string().max(200).optional(),
  categoryId: Joi.number().integer().positive().required().messages({
    'any.required': '分类是必填项',
  }),
  type: Joi.string().valid('food', 'toy', 'accessory').default('food'),
  price: Joi.number().min(0).precision(2).required().messages({
    'number.min': '价格不能为负',
    'any.required': '价格是必填项',
  }),
  originalPrice: Joi.number().min(0).precision(2).optional(),
  image: Joi.string().max(500).optional(),
  images: Joi.array().items(Joi.string()).max(10).optional(),
  description: Joi.string().max(2000).optional(),
  stock: Joi.number().integer().min(0).default(0),
  effect: Joi.object({
    target: Joi.string().valid('satiety', 'mood').required(),
    value: Joi.number().integer().min(1).max(100).required(),
  }).optional(),
  customization: Joi.object({
    slot: Joi.string().required(),
    assetId: Joi.string().required(),
  }).optional(),
  tags: Joi.array().items(Joi.string().max(20)).max(10).optional(),
}).unknown(false);

const updateProductSchema = createProductSchema.fork(
  ['name', 'categoryId', 'price'],
  (schema) => schema.optional()
);

const productListQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(100).default(10),
  categoryId: Joi.number().integer().positive().optional(),
  type: Joi.string().valid('food', 'toy', 'accessory').optional(),
  keyword: Joi.string().max(50).optional(),
  sort: Joi.string().valid('price_asc', 'price_desc', 'sales_desc', 'rating_desc', 'newest').default('newest'),
  minPrice: Joi.number().min(0).optional(),
  maxPrice: Joi.number().min(0).optional(),
}).unknown(false);

const createOrderSchema = Joi.object({
  items: Joi.array().items(
    Joi.object({
      productId: Joi.number().integer().positive().required(),
      quantity: Joi.number().integer().min(1).max(99).required(),
    })
  ).min(1).max(20).required().messages({
    'array.min': '订单至少包含一个商品',
    'any.required': '订单商品是必填项',
  }),
  petId: Joi.number().integer().positive().required().messages({
    'any.required': '请指定扣款的宠物 ID',
  }),
  remark: Joi.string().max(200).optional(),
}).unknown(false);

const cartItemSchema = Joi.object({
  productId: Joi.number().integer().positive().required(),
  quantity: Joi.number().integer().min(1).max(99).default(1),
}).unknown(false);

module.exports = {
  createProductSchema,
  updateProductSchema,
  productListQuerySchema,
  createOrderSchema,
  cartItemSchema,
};
