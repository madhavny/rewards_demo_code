import express from 'express';
import { categoryList, deleteCategory, productList, addEditCategory, addProduct, deleteProduct } from './index.js';
import { verifyToken } from '@shared/middlewares/auth.middleware.js';
import { asyncHandler } from '@shared/helpers/asyncHandler.js'
import { payloadCheck } from '@shared/helpers/commonHandler.js';

const router = express.Router();

router.post(
    '/categoryList',
    verifyToken,
    payloadCheck(categoryList),
    asyncHandler(categoryList)
);

router.post(
    '/deleteCategory',
    verifyToken,
    payloadCheck(deleteCategory),
    asyncHandler(deleteCategory)
);

router.post(
    '/productList',
    verifyToken,
    payloadCheck(productList),
    asyncHandler(productList)
);

router.post(
    '/addEditCategory',
    verifyToken,
    payloadCheck(addEditCategory),
    asyncHandler(addEditCategory)
);

router.post(
    '/addProduct',
    verifyToken,
    payloadCheck(addProduct),
    asyncHandler(addProduct)
);

router.post(
    '/deleteProduct',
    verifyToken,
    payloadCheck(deleteProduct),
    asyncHandler(deleteProduct)
);

export default router;