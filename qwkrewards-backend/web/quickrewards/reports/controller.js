import fs from "fs";
import path from "path"; 
import { downloadStockLedgerCSV, downloadInfluencerLedgerCSV } from "./index.js";

export const downloadStockLedgerFile = async (req, res) => {
  try {
    const filter = req.body.filter || req.query.filter || {};
    const filePath = await downloadStockLedgerCSV(filter);

    if (!filePath) {
      return res.status(404).json({
        success: false,
        message: "No records found to export",
      });
    }

    const fileName = path.basename(filePath);

    return res.status(200).json({
      success: true,
      message: "Downloaded Successfully",
      fileName: `uploads/Download_excel/${fileName}`,
    });
  } catch (error) {
    console.error("Error in downloadStockLedgerFile:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

export const downloadInfluencerLedgerFile = async (req, res) => {
  try {
    const filter = req.body.filter || req.query.filter || {};
    const filePath = await downloadInfluencerLedgerCSV(filter);

    if (!filePath) {
      return res.status(404).json({
        success: false,
        message: "No records found to export",
      });
    }

    const fileName = path.basename(filePath);

    return res.status(200).json({
      success: true,
      message: "Downloaded Successfully",
      fileName: `uploads/Download_excel/${fileName}`,
    });
  } catch (error) {
    console.error("Error in downloadInfluencerLedgerCSV:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};