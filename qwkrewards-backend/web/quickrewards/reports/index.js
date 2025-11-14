import { prisma } from "@shared/config/database.js";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
dotenv.config();

function toCSV(rows, headers) {
  const csvRows = [];
  csvRows.push(headers.join(",")); // header row

  rows.forEach(row => {
    const values = headers.map(h => {
      let val = row[h] ?? "";
      if (typeof val === "string") {
        val = `"${val.replace(/"/g, '""')}"`; // escape quotes
      }
      return val;
    });
    csvRows.push(values.join(","));
  });

  return csvRows.join("\r\n");
}

export async function downloadStockLedgerCSV(filter = {}) {
  let dateWhere;
  if (filter.dateCreated) {
    const start = new Date(`${filter.dateCreated}T00:00:00`);
    const end = new Date(`${filter.dateCreated}T23:59:59.999`);
    dateWhere = { gte: start, lte: end };
  }

  const ledgers = await prisma.ssStockLedger.findMany({
    where: {
      ...(dateWhere ? { date_created: dateWhere } : {}),
    },
    orderBy: { id: "desc" },
    select: { date_created: true, influencer_id: true, influencer_name: true, influencer_mobile: true, transfer_to_id: true, transfer_to_name: true, transfer_to_mobile: true, prod_name: true, coupon_code: true, ledger_type: true },
  });

  if (!ledgers.length) return null;

  const allInfluencerIds = Array.from(
    new Set(
      ledgers
        .flatMap(l => [l.influencer_id, l.transfer_to_id])
        .filter(id => typeof id === "number" && id > 0)
    )
  );

  const influencers = allInfluencerIds.length
    ? await prisma.influencerCustomer.findMany({
        where: { id: { in: allInfluencerIds } },
        select: { id: true, uniqueId: true },
      })
    : [];

  const infIdToUniqueId = new Map(influencers.map(i => [i.id, i.uniqueId ?? ""]));

  const codes = Array.from(
    new Set(
      ledgers.map(l => l.coupon_code).filter(c => !!c && c.trim() !== "")
    )
  );

  const coupons = codes.length
    ? await prisma.offerCoupon.findMany({
        where: { couponCode: { in: codes } },
        select: { couponCode: true, serial_no: true },
      })
    : [];

  const codeToSerial = new Map(coupons.map(c => [String(c.couponCode), c.serial_no ?? ""]));

  const rows = ledgers.map((r, idx) => ({
    "Sr No": idx + 1,
    "Date": r.date_created ? new Date(r.date_created).toISOString().slice(0, 10) : "",
    "Transfer From": r.influencer_name ?? "",
    "Transfer From Mobile": r.influencer_mobile ?? "",
    "Transfer From Unique Code": infIdToUniqueId.get(r.influencer_id) ?? "",
    "Transfer To": r.transfer_to_name ?? "",
    "Transfer To Mobile": r.transfer_to_mobile ?? "",
    "Transfer To Unique Code": infIdToUniqueId.get(r.transfer_to_id) ?? "",
    "Product Detail": r.prod_name ?? "",
    "Coupon Code": r.coupon_code ?? "",
    "Serial No": r.coupon_code ? (codeToSerial.get(r.coupon_code) ?? "") : "",
    "Ledger Type": r.ledger_type ?? "",
  }));

  const headers = Object.keys(rows[0]);
  const csvContent = toCSV(rows, headers);

  const uploadDir = path.join(process.cwd(), "uploads", "Download_excel");
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

  const filePath = path.join(uploadDir, "stock_ledger_export.csv");
  fs.writeFileSync(filePath, csvContent, "utf8");

  return filePath;
}

export async function downloadInfluencerLedgerCSV(filter = {}) {
  let dateWhere;
  if (filter.dateCreated) {
    const start = new Date(`${filter.dateCreated}T00:00:00`);
    const end = new Date(`${filter.dateCreated}T23:59:59.999`);
    dateWhere = { gte: start, lte: end };
  }

  const rowsBase = await prisma.influencerLedger.findMany({
    where: {
      ...(dateWhere ? { date_created: dateWhere } : {}),
      ...(filter.payoutStatus ? { payoutStatus: filter.payoutStatus } : {}),
    },
    orderBy: { id: "desc" },
    select: {
      dateCreated: true,
      trans_id: true,
      influencer_mobile: true,
      upiId: true,
      credit: true,
      couponCode: true,
      payoutStatus: true,
      transactionRemark: true,
      payoutUniqueRequestNumber: true,
    },
  });

  if (!rowsBase.length) return null;

  const codes = Array.from(
    new Set(
      rowsBase
        .map(r => r.couponCode)
        .filter(c => !!c && String(c).trim() !== "")
    )
  );

  const coupons = codes.length
    ? await prisma.offerCoupon.findMany({
        where: { couponCode: { in: codes } },
        select: { couponCode: true, serial_no: true },
      })
    : [];

  const codeToSerial = new Map(
    coupons.map(c => [String(c.couponCode), c.serial_no ?? ""])
  );

  const rows = rowsBase.map(r => ({
    "Date of Txn": r.dateCreated ? new Date(r.dateCreated).toISOString().slice(0, 10) : "",
    "Txn Id": r.trans_id ?? "",
    "Retailer Mobile No.": r.influencer_mobile ?? "",
    "Retailer UPI Id": r.upiId ?? "",
    "Cash Reward Amt": typeof r.credit === "number" ? r.credit : (r.credit ?? ""),
    "Qr Code": r.couponCode ?? "",
    "Serial No": r.couponCode ? (codeToSerial.get(String(r.couponCode)) ?? "") : "",
    "Payment Status": r.payoutStatus ?? "",
    "Txn Remark": r.transactionRemark ?? "",
    "Payout URN": r.payoutUniqueRequestNumber ?? "",
  }));

  const headers = Object.keys(rows[0]);
  const csvContent = toCSV(rows, headers);

  const uploadDir = path.join(process.cwd(), "uploads", "Download_excel");
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

  const filePath = path.join(uploadDir, "influencer_payouts_export.csv");
  fs.writeFileSync(filePath, csvContent, "utf8");

  return filePath;
}