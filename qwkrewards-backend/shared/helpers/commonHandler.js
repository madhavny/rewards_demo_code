import { prisma } from '../config/database.js';
import dotenv from 'dotenv';
dotenv.config();

export const get = (path, fallback = '') => path ?? fallback;

export const payloadCheck = (fn) => {
  return (req, res, next) => {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ error: "Request payload is empty. Please provide data." });
    }
    next();
  };
};

export const getLedgerBalanceInfluencer = async (influencerId) => {
  try {
    const lastEntry = await prisma.influencerLedger.findFirst({
      where: {
        influencerId: influencerId,
      },
      orderBy: {
        id: 'desc',
      },
      select: {
        balance: true,
      },
    });

    if (lastEntry) {
      return { balance: lastEntry.balance };
    } else {
      return { balance: 0 };
    }
  } catch (error) {
    console.error('Error fetching ledger balance:', error);
    throw new Error('Failed to fetch influencer balance');
  }
};