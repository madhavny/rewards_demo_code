import { generateMobileOtp, storeOtp, verifyOtp as verifyOtpService } from "@shared/services/otp.service.js";
import { sendOtpSms } from "@shared/services/sms.service.js";
import { prisma } from "@shared/config/database.js";
import jwt from "jsonwebtoken";
import redisClient from "@shared/config/redis.js";
import "dotenv/config";

export const generateToken = async (data) => {
  const token = jwt.sign({ data }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
  await redisClient.set(`jwt:${token}`, "valid");

  return token;
};

export const requestOtp = async (req, res, next) => {
  const { phone } = req.body;

  if (!phone) {
    return res.status(400).json({
      success: false,
      message: "phone number are required.",
    });
  }

  try {
    const otp = generateMobileOtp();

    // Store and send OTP for all requests
    // Note: This allows new user registration while maintaining security
    storeOtp(phone, otp, "mobile");

    if (process.env.SMS_GATEWAY === "true") {
      await sendOtpSms(phone, otp);
    } else {
      console.log(`Simulated OTP for ${phone}: ${otp}`);
    }

    // Generic response to prevent user enumeration
    return res.status(200).json({
      success: true,
      message: "OTP has been sent to your mobile number",
    });
  } catch (error) {
    next(error);
    console.error("Error in requestOtp:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to process OTP request.",
    });

  }
};

export const verifyOtp = async (req, res, next) => {
  const { phone, otp, couponCode } = req.body;

  try {
    if (!phone || !otp) {
      return res.status(400).json({
        success: false,
        message: "Phone number and OTP are required",
      });
    }

    const isValid = await verifyOtpService(phone, otp, "mobile");

    if (!isValid) {
      return res.status(200).json({
        success: false,
        message: "Invalid OTP",
      });
    }

    let type = 3;
    let typeName = 'Retailer';
    let couponDetail = '';

    if (couponCode && couponCode.trim() !== '') {
      couponDetail = await prisma.offerCoupon.findFirst({
        where: { couponCode: couponCode.trim(), del: false }, 
        select: { couponType: true } 
      });

      if (!couponDetail) {
        return res.status(400).json({
          success: false,
          message: "Invalid Coupon Code",
        });
      }

      if (couponDetail.couponType === 'Master Box') {
        type = 1;
        typeName = 'Distributor';
      } else if (couponDetail.couponType === 'Item Box') {
        type = 3;
        typeName = 'Retailer';
      } else {
        return res.status(400).json({
          success: false,
          message: "Invalid Coupon Type",
        });
      }
    }

    const influencer = await prisma.influencerCustomer.findFirst({ where: { del: 0, OR: [ { mobileNo: phone }, { supportContactNo: { contains: phone } } ] } });

    if (influencer) {
      // Check if user is inactive
      if (influencer.loginStatus === false) {
        return res.status(200).json({
          success: false,
          message: "You are Inactive. Please Contact Admin",
        });
      }

      const influencerType = influencer.type || type;
      const influencerTypeName = influencer.influencerType || typeName;

      // Generate Token and Pass in Result
      const token = await generateToken(influencer);

      return res.status(200).json({
        success: true,
        message: "Login successful",
        token,
        type: influencerType,
        typeName: influencerTypeName,       
        isRegistered: true,
        redirect: "dashboard",
        userId: influencer.id,
      });
    } else {
      // Retailer Register
      if (type == 3) {
        const currentDate = new Date().toISOString();

        const newInfluencer = await prisma.influencerCustomer.create({
          data: {
            orgId: 5,
            dateCreated: currentDate,
            createdBy: 0,
            createdByType: "Self",
            companyName: "",
            name: "",
            mobileNo: phone,
            type: type,
            influencerType: typeName,
            loginStatus: true,
            firstLogin: new Date(),
            latestLogin: new Date(),
            del: 0,
            uniqueId: "",
            lastScanDate: null,
            country: "India",
            address: "",
            pincode: "",
            state: "",
            district: "",
            city: "",
            status: "Approved",
          },
        });

        // Prefix for Retailer
        const prefix = "RET";
        await prisma.influencerCustomer.update({
          where: { id: newInfluencer.id },
          data: { uniqueId: `${prefix}${newInfluencer.id}` },
        });

        const token = await generateToken(newInfluencer);

        return res.status(201).json({
          success: true,
          message: "Retailer registered successfully",
          token,
          type,
          typeName,
          isRegistered: true,
          redirect: "dashboard",
          userId: newInfluencer.id,
        });
      } else {
        // For Distributor
        return res.status(200).json({
          success: true,
          message: "OTP verified",
          redirect: "registration",
          type,
          typeName,
          token: "",
          userId: "",
        });
      }
    }
  } catch (error) {
    console.error("OTP verification error:", error);
    next(error);
  }
};

export const registerUser = async (req, res, next) => {
  const { basicInfo = {} } = req.body;

  const { name, contact_person, mobile, state, city, district, pincode, address, type, typeName } = basicInfo;

  try {
    // Validation
    if (!mobile) {
      return res.status(400).json({ 
        success: false,
        error: "Mobile number is required." 
      });
    }

    const existingInfluencer = await prisma.InfluencerCustomer.findFirst({
      where: { mobileNo: mobile },
    });

    if (existingInfluencer) {
      return res.status(400).json({
        success: false,
        message: "Mobile number already exists.",
      });
    }

    const currentDate = new Date().toISOString();

    const newInfluencer = await prisma.InfluencerCustomer.create({
      data: {
        orgId: 5,
        dateCreated: currentDate,
        createdBy: 0,
        createdByType: "Self",
        companyName: name || '',
        name: contact_person || '',
        mobileNo: mobile,
        type: type,
        influencerType: typeName,
        loginStatus: true,
        firstLogin: new Date(),
        latestLogin: new Date(),
        del: 0,
        uniqueId: '',
        lastScanDate: null,
        
        // Address Info
        country: "India",
        address: address || '',
        pincode: pincode || '',
        state: state || '',
        district: district || '',
        city: city || '',
        status: "Approved",
      },
    });

    let prefix = '';
    if (type == 1) {
      prefix = 'AD';
    } else if (type == 3) {
      prefix = 'RET';
    }

    await prisma.influencerCustomer.update({
      where: { id: newInfluencer.id },
      data: { uniqueId: `${prefix}${newInfluencer.id}` },
    });

    const influencer = await prisma.influencerCustomer.findFirst({ where: { id: newInfluencer.id } });

    const token = await generateToken(influencer);

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      result: newInfluencer.id,
      token,
    });

  } catch (error) {
    console.error("Registration error:", error);
    return next(error);
  }
};

export const getUserDetail = async (req, res, next) => {
  const { id } = req.user;

  try {
    const user = await prisma.influencerCustomer.findFirst({
      where: { id: Number(id) },
      select: {
        type: true,
        influencerType: true,
        companyName: true,
        name: true,
        mobileNo: true,
        totalEarnings: true,
        totalScan: true,
        totalStockIn: true,
        totalStockOut: true,
        status: true,
        uniqueId: true,
        upiId: true
      }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
        result: {},
      });
    }

    return res.status(200).json({
      success: true,
      message: `User Detail`,
      result: user,
    });
  } catch (error) {
    console.error("Error fetching user:", error);
    return next(error);
  }
};

export const getPincodeDetails = async (req, res, next) => {
  const { pincode } = req.body;

  if (!pincode) {
    return res.status(400).json({
      success: false,
      message: "Pincode is required",
    });
  }

  try {
    const stateData = await prisma.AbqPostalMaster.findFirst({
      where: {
        pincode: parseInt(pincode, 10),
        del: false,
      }
    });

    const cityData = await prisma.AbqPostalMaster.findMany({
      where: {
        pincode: parseInt(pincode, 10),
        del: false,
      },
      orderBy: {
        city: "asc",
      },
      select: {
        city: true,
      }
    });

    if (!stateData) {
      return res.status(404).json({
        success: false,
        message: "No Data Found",
        result: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Success",
      result: stateData,
      city: cityData,
    });
  } catch (error) {
    return next(error);
  }
};

export const getQrScanOffers = async (req, res, next) => {
  try {
    const offers = await prisma.qrScanOffer.findMany({
      where: { del: 0 },
      select: {
        id: true,
        bg: true,
        prod_id: true,
        prod_name: true,
        sub_title: true,
        date_value: true,
        qr_scan_target: true,
        cash_reward: true,
      },
      orderBy: [
        { prod_id: 'asc' },
        { qr_scan_target: 'asc' }
      ],
    });

    if (!offers || offers.length === 0) {
      return res.status(200).json({
        success: false,
        message: "No Data Found",
        result: [],
      });
    }

    // group by prod_id + prod_name
    const grouped = offers.reduce((acc, curr) => {
      const key = curr.prod_id;
      if (!acc[key]) {
        acc[key] = {
          id: curr.prod_id,
          prod_name: curr.prod_name,
          bg: curr.bg,
          sub_title: curr.sub_title,
          date_value: curr.date_value,
          offers: []
        };
      }
      acc[key].offers.push({
        id: curr.id,
        qr_scan_target: curr.qr_scan_target,
        cash_reward: curr.cash_reward
      });
      return acc;
    }, {});

    return res.status(200).json({
      success: true,
      message: "Success",
      result: Object.values(grouped),
    });
  } catch (error) {
    console.error('Error fetching QR scan offers:', error);
    return next(error);
  }
};