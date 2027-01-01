
const Joi = require("joi");

module.exports.listingSchema = Joi.object({
  rooms:Joi.string().allow('').max(600),
  listing: Joi.object({
    title: Joi.string().required(),
    description: Joi.string().required(),
    location: Joi.string().required(),
    country: Joi.string().required(),
    price: Joi.number().required().min(0),
    capacity:Joi.number().integer().min(1).max(50).allow(null),
    bedrooms:Joi.number().integer().min(0).max(100).allow(null),
    bathrooms:Joi.number().integer().min(0).max(100).allow(null),
    propertyType:Joi.string().max(50).allow(''),
    amenities:Joi.array().items(Joi.string().max(50)).max(25),
    latitude:Joi.number().min(-90).max(90).allow(null),
    longitude:Joi.number().min(-180).max(180).allow(null),
    weekendPrice:Joi.number().min(1).allow(null),
    cleaningFee:Joi.number().min(0).allow(null),
    image: Joi.object({
      url: Joi.string().allow("", null),
      filename: Joi.string().optional(),
    }).allow(null) ,
    category: Joi.string().required(),

  }).required()
});

module.exports.reviewSchema = Joi.object({
  review: Joi.object({
    rating: Joi.number().required().min(1).max(5),
    comment: Joi.string().required(),
  }).required(),
});