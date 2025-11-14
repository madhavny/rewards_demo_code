import Joi from 'joi';
import { isValidPhoneNumber } from 'libphonenumber-js';

const validatePhone = (value, helpers) => {
    let phone = value;
    
    if (/^\d{10}$/.test(value)) {
        phone = `+91${value}`;
    }

    if (!isValidPhoneNumber(phone, 'IN')) {
        return helpers.message('Phone number is not valid.');
    }
    return value;
};

export const getPincodeSchema = Joi.object({
    pincode: Joi.number().required().messages({
        'any.required': 'Pincode is required.',
        'string.empty': 'Pincode cannot be empty.',
    }),
});

export const verifyOtpSchema = Joi.object({
    phone: Joi.string()
        .custom(validatePhone, 'Phone number validation')
        .required()
        .messages({
            'any.required': 'Phone number is required.',
            'string.base': 'Phone number must be a string.',
        }),
    otp: Joi.string()
        .length(6)
        .pattern(/^\d{6}$/)
        .required()
        .messages({
            'string.length': 'OTP must be exactly 6 digits.',
            'string.pattern.base': 'OTP must contain only digits.',
            'any.required': 'OTP is required.',
        }),
    couponCode: Joi.string()
        .allow('')
        .optional()
        .messages({
            'string.base': 'Coupon Code must be a string.',
        }),
});

export const registrationSchema = Joi.object({
    basicInfo: Joi.object({
        mobile: Joi.string().custom(validatePhone).required().messages({
            'any.required': 'Mobile number is required.',
            'string.empty': 'Mobile number cannot be empty.',
        }),

        type: Joi.number().required().messages({
            'any.required': 'Influencer type is required.',
        }),

        typeName: Joi.string().min(2).required().messages({
            'string.min': 'Influencer type name must be at least 2 characters.',
            'any.required': 'Influencer type name is required.',
            'string.empty': 'Influencer type name cannot be empty.',
        }),

        name: Joi.string().min(2).optional().messages({
            'string.min': 'User name must be at least 2 characters.',
            'string.empty': 'User name cannot be empty.',
        }),

        contact_person: Joi.string().min(2).optional().messages({
            'string.min': 'Contact person must be at least 2 characters.',
            'string.empty': 'Contact person cannot be empty.',
        }),

        country: Joi.string().optional(),

        address: Joi.string().optional().messages({
            'string.empty': 'Address cannot be empty.',
        }),

        pincode: Joi.number().optional(),

        state: Joi.string().optional().messages({
            'string.empty': 'State cannot be empty.',
        }),

        district: Joi.string().optional().messages({
            'string.empty': 'District cannot be empty.',
        }),

        city: Joi.string().optional().messages({
            'string.empty': 'City cannot be empty.',
        })
    }).required()
});