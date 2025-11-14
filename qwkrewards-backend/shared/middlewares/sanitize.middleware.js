import { body, param, query, validationResult } from 'express-validator';

export const sanitizeRules = {
  text: [
    body('*').trim().escape(),
    query('*').trim().escape(),
    param('*').trim().escape()
  ],

  preserve: (fields) => fields.map(field =>
    body(field).trim().customSanitizer(value => {
      return value.replace(/[<>;"']/g, '');
    })
  ),

  phone: (field) => body(field).trim().customSanitizer(value => {
    return value.replace(/[^\d+]/g, '');
  }),

  email: (field) => body(field).trim().normalizeEmail().escape(),

  numeric: (field) => body(field).toInt(),

  boolean: (field) => body(field).toBoolean()
};

export const validateSanitization = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Invalid input data',
      errors: errors.array()
    });
  }
  next();
};

export const sanitizeCouponCode = body('couponCode')
  .trim()
  .customSanitizer(value => {
    if (!value) return value;
    // Allow only alphanumeric and hyphens
    return value.replace(/[^A-Za-z0-9-]/g, '');
  })
  .isLength({ min: 1, max: 100 })
  .withMessage('Coupon code must be between 1 and 100 characters');

export const sanitizeUpiId = body('upi')
  .optional()
  .trim()
  .customSanitizer(value => {
    if (!value) return value;
    return value.replace(/[^A-Za-z0-9@.\-_]/g, '');
  })
  .isLength({ max: 100 })
  .withMessage('Invalid UPI ID format');

export const sanitizeName = (field = 'name') => body(field)
  .optional()
  .trim()
  .customSanitizer(value => {
    if (!value) return value;
    return value.replace(/<[^>]*>/g, '').substring(0, 100);
  });

export const sanitizeAll = (req, res, next) => {
  const sanitizeValue = (value) => {
    if (typeof value === 'string') {
      return value
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
        .replace(/javascript:/gi, '')
        .trim();
    }
    if (typeof value === 'object' && value !== null) {
      Object.keys(value).forEach(key => {
        value[key] = sanitizeValue(value[key]);
      });
    }
    return value;
  };

  if (req.body) {
    req.body = sanitizeValue(req.body);
  }

  if (req.query) {
    req.query = sanitizeValue(req.query);
  }

  if (req.params) {
    req.params = sanitizeValue(req.params);
  }

  next();
};
