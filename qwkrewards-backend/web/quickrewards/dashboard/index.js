import { prisma } from '@shared/config/database.js';
import { format } from "date-fns";
import dotenv from 'dotenv';
dotenv.config();

export const leftNavigationCount = async (req, res, next) => {
  try {
    // Categories
    data.segment = await prisma.masterCategory.count({
      where: { del: false },
    });

    // Products
    data.product = await prisma.masterProduct.count({
      where: { del: false },
    });

    const result = { data };

    return res.status(200).json({
      success: true,
      result,
    });
  } catch (error) {
    console.error("Error in leftNavigationCounter:", error);
    return next(error);
  }
};

export const getInfluencerNetwork = async (req, res, next) => {
  try {
    const result = await prisma.distributionNetwork.findMany({
      where: { del: false, distribution_type: "Influencer" },
      orderBy: { order_by: "asc" },
    });

    const resultWithCounts = await Promise.all(
      result.map(async (network) => {
        const dr_count = await prisma.influencerCustomer.count({
          where: { del: 0, type: network.type },
        });

        return {
          ...network,
          dr_count,
        };
      })
    );

    return res.status(200).json({
      success: true,
      message: "Success",
      resultWithCounts,
    });
  } catch (error) {
    console.error("Error fetching distribution networks:", error);
    return next(error);
  }
};

export const getAssignUserModule = async (req, res, next) => {
  try {
    const { id } = req.user;

    const assignModule = await prisma.assignUserModule.findMany({
      where: {
        del: false,
        sfaUserId: id
      }
    });

    return res.status(200).json({
      success: true,
      message: "Assigned modules fetched successfully",
      result: assignModule
    });

  } catch (error) {
    console.error("Error fetching assign user module:", error);
    return next(error);
  }
};

export const totalScansAndEarns = async (req, res, next) => {
  try {
    const result = await prisma.influencerCustomer.aggregate({
      _sum: {
        totalStockOut: true,
        totalStockIn: true,
        totalScan: true,
        totalEarnings: true
      }
    });

    const [factoryStockOut, ssStockOut, ssStockIn, distStockOut, distStockIn, retailerScans, retailerEarnings] = await Promise.all([
      prisma.influencerCustomer.aggregate({
        _sum: { totalStockOut: true },
        where: { type: 7, del: 0 }
      }),
      prisma.influencerCustomer.aggregate({
        _sum: { totalStockOut: true },
        where: { type: 5, del: 0 }
      }),
      prisma.influencerCustomer.aggregate({
        _sum: { totalStockIn: true },
        where: { type: 5, del: 0 }
      }),
      prisma.influencerCustomer.aggregate({
        _sum: { totalStockOut: true },
        where: { type: 1, del: 0 }
      }),
      prisma.influencerCustomer.aggregate({
        _sum: { totalStockIn: true },
        where: { type: 1, del: 0 }
      }),
      prisma.influencerCustomer.aggregate({
        _sum: { totalScan: true },
        where: { type: 3, del: 0 }
      }),
      prisma.influencerCustomer.aggregate({
        _sum: { totalEarnings: true },
        where: { type: 3, del: 0 }
      })
    ]);

    const formattedResult = {
      factoryStockOut: factoryStockOut._sum.totalStockOut || 0,
      ssStockOut: ssStockOut._sum.totalStockOut || 0,
      ssStockIn: ssStockIn._sum.totalStockIn || 0,
      distStockOut: distStockOut._sum.totalStockOut || 0,
      distStockIn: distStockIn._sum.totalStockIn || 0,
      retailerScans: retailerScans._sum.totalScan || 0,
      retailerEarnings: retailerEarnings._sum.totalEarnings || 0
    };

    return res.status(200).json({
      success: true,
      message: "Success",
      result: formattedResult
    });
  } catch (error) {
    console.error("Error fetching total scans and earns:", error);
    return next(error);
  }
};

export const monthlyRetailerReport = async (req, res) => {
  try {
    const { tab } = req.body;

    const ledger = await prisma.influencerLedger.findMany({
      where: { influencer_type_id: 3 },
      select: {
        credit: true,
        dateCreated: true,
      },
      orderBy: { dateCreated: 'asc' }
    });

    const resultMap = new Map();

    ledger.forEach(row => {
      let key;
      if (tab && tab.toLowerCase() === "daily") {
        key = format(new Date(row.dateCreated), "yyyy-MM-dd"); // daily
      } else {
        key = format(new Date(row.dateCreated), "MMM-yyyy"); // monthly
      }

      const prev = resultMap.get(key) || 0;
      resultMap.set(key, prev + (row.credit || 0));
    });

    const result = Array.from(resultMap.entries()).map(([period, totalCredit]) => ({
      period,
      totalCredit
    }));

    return res.status(200).json({
      statusCode: 200,
      statusMsg: "Success",
      result
    });

  } catch (error) {
    console.error("Error fetching monthly retailer report:", error);
    return res.status(500).json({
      statusCode: 500,
      statusMsg: "Error",
      error: error.message
    });
  }
};