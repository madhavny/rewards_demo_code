import express from "express";
import { verifyToken } from "@shared/middlewares/auth.middleware.js";
import { asyncHandler } from "@shared/helpers/asyncHandler.js";
import { payloadCheck } from "@shared/helpers/commonHandler.js";
import { upload, handleMulterError } from "@shared/config/multer.js";
import { downloadStockLedgerFile, downloadInfluencerLedgerFile } from "./controller.js";

const router = express.Router();

router.post(
  "/downloadStockLedgerFile",
  verifyToken,
  payloadCheck(downloadStockLedgerFile),
  asyncHandler(downloadStockLedgerFile)
);

router.post(
  "/downloadInfluencerLedgerFile",
  verifyToken,
  payloadCheck(downloadInfluencerLedgerFile),
  asyncHandler(downloadInfluencerLedgerFile)
);

export default router;