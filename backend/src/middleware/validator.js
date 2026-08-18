import Joi from 'joi';

const schemas = {
  register: Joi.object({
    email: Joi.string().email().required().max(255),
    name: Joi.string().min(2).max(100).required(),
    password: Joi.string().min(8).max(128).required(),
    role: Joi.string().valid('supplier', 'buyer').required(),
    region: Joi.string().max(100).allow(''),
    phone: Joi.string().max(20).allow(''),
  }),
  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),
  refresh: Joi.object({
    refreshToken: Joi.string().required(),
  }),
  createProduct: Joi.object({
    productName: Joi.string().min(2).max(100).required(),
    grade: Joi.string().max(50).required(),
    moisture: Joi.number().min(0).max(100).required(),
    foreignMatter: Joi.number().min(0).max(100).required(),
    brokenRatio: Joi.number().min(0).max(100).required(),
    packing: Joi.string().max(50).required(),
    quantityMt: Joi.number().min(0.1).max(10000).required(),
    priceTzs: Joi.number().min(1000).max(10000000).required(),
    region: Joi.string().max(100).required(),
    description: Joi.string().max(1000).required(),
    harvestDate: Joi.date().required(),
    storage: Joi.string().max(100).required(),
    certification: Joi.string().max(100).allow(''),
    images: Joi.array().items(Joi.string()).max(5),
  }),
  createOrder: Joi.object({
    productId: Joi.number().integer().min(1).required(),
    quantityMt: Joi.number().min(0.1).max(10000).required(),
  }),
};

export const validate = (schemaName) => {
  return (req, res, next) => {
    const schema = schemas[schemaName];
    if (!schema) return next();

    const { error } = schema.validate(req.body, { abortEarly: false });
    if (error) {
      const messages = error.details.map((d) => d.message);
      return res.status(400).json({ error: 'Validation failed', details: messages });
    }
    next();
  };
};
