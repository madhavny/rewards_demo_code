import { prisma } from '@shared/config/database.js';
import dotenv from 'dotenv';
dotenv.config();

export const influencerList = async (req, res, next) => {
  try {
    const { type, filter = {}, pagelimit, start = 0 } = req.body;

    if (!type) {
      return res.status(400).json({ success: false, message: "Type is Required" });
    }

    let where = { del: 0, type: Number(type) };

    if (filter.date_from && filter.date_to) {
      where.dateCreated = {
        gte: new Date(filter.date_from),
        lte: new Date(filter.date_to),
      };
    }
    if (filter.dateCreated) { where.dateCreated = new Date(filter.dateCreated); }
    if (filter.mobileNo) where.mobileNo = { contains: filter.mobileNo };
    if (filter.name) where.name = { contains: filter.name };
    if (filter.companyName) where.companyName = { contains: filter.companyName };
    if (filter.uniqueId) where.uniqueId = { contains: filter.uniqueId };
    if (filter.upiId) where.upiId = { contains: filter.upiId };
    if (filter.totalScan) where.totalScan = Number(filter.totalScan);
    if (filter.totalEarnings) where.totalEarnings = Number(filter.totalEarnings);
    if (filter.totalStockIn) where.totalStockIn = Number(filter.totalStockIn);
    if (filter.totalStockOut) where.totalStockOut = Number(filter.totalStockOut);
    if (filter.state) where.state = { contains: filter.state };
    if (filter.city) where.city = { contains: filter.city };
    if (filter.district) where.district = { contains: filter.district };
    if (filter.country) where.country = { contains: filter.country };
    if (filter.login_status === "1") where.loginStatus = true;
    if (filter.login_status === "0") where.loginStatus = false;

    const [result, count, allCount, defaultHeaderData] = await Promise.all([
      prisma.influencerCustomer.findMany({
        where,
        skip: start ? Number(start) : 0,
        take: pagelimit && pagelimit != 0 ? Number(pagelimit) : undefined,
        orderBy: { id: "desc" },
      }),
      prisma.influencerCustomer.count({ where }),
      prisma.influencerCustomer.count({
        where: { del: 0, type: Number(type) },
      }),

      prisma.$queryRaw`
        SELECT 
          header_name AS header,
          colFilterType AS filterType,
          prismaColName AS accessorKey,
          colDataType AS type
        FROM contract_header
        WHERE show_for_type LIKE CONCAT('%', ${type}, '%')
          AND module_id = 4
          AND headerType = 'List'
          AND del = 0
        ORDER BY default_sequence_number ASC
      `,
    ]);

    return res.json({
      success: true,
      result,
      headerData: defaultHeaderData,
      count,
      tab_count: { all_count: allCount },
    });

  } catch (error) {
    console.error("Error in influencerCustomerList:", error);
    return next(error);
  }
};

export const addInfluencer = async (req, res, next) => {
  try {
    const { data } = req.body;

    if (!data?.mobileNo) return res.status(200).json({ success: false, message: 'Mobile No is Required' });
    if (!data?.type) return res.status(200).json({ success: false, message: 'Type is Required' });
    if (!data?.influencerType) return res.status(200).json({ success: false, message: 'Influencer Type is Required' });
    if (!data?.name) return res.status(200).json({ success: false, message: 'Name is Required' });
    if (!data?.uniqueId) return res.status(200).json({ success: false, message: 'Unique Code is Required' });

    const existingUniqueId = await prisma.influencerCustomer.findFirst({
      where: { del: 0, uniqueId: data.uniqueId},
    });

    if (existingUniqueId) {
      return res.status(200).json({ success: false, message: 'Unique Code Already Exists !' });
    }

    const existingInfluencer = await prisma.influencerCustomer.findFirst({
      where: { del: 0, OR: [ { mobileNo: data.mobileNo }, { supportContactNo: { contains: data.mobileNo } } ] },
    });

    if (existingInfluencer) {
      return res.status(200).json({ success: false, message: 'Mobile No Already Exists !' });
    }

    const insertData = {
      dateCreated: new Date(),
      createdBy: 1,
      createdByType: 'Admin',
      companyName: data.name,
      name: data.name,
      mobileNo: data.mobileNo,
      type: Number(data.type),
      influencerType: data.influencerType,
      uniqueId: data.uniqueId,
      status: 'Approved',
      country: 'INDIA',
      testUserFlag: false,
      loginStatus: true,
    };

    if ('state' in data) insertData.state = data.state;
    if ('district' in data) insertData.district = data.district;
    if ('district' in data) insertData.city = data.district;

    const inserted = await prisma.influencerCustomer.create({ data: insertData });

    return res.status(200).json({ success: true, id: inserted.id });

  } catch (error) {
    console.error('Error in addInfluencer:', error);
    return next(error);
  }
};

export const updateUpiId = async (req, res, next) => {
  try {
    const { id, upiId } = req.body;

    if (!id ) return res.status(200).json({ success: false, message: "Id is Required" });
    if (!upiId) return res.status(200).json({ success: false, message: "Upi Id is Required" });
    
    const updated = await prisma.influencerCustomer.updateMany({
      where: { id: Number(id) },
      data: { upiId: upiId },
    });

    if (updated.count > 0) {
      return res.status(200).json({
        success: true,
        message: "Upi Updated Successfully",
      });
    } else {
      return res.status(200).json({
        success: false,
        message: "Update Failed or Influencer not found",
      });
    }
  } catch (error) {
    console.error("updateUpiId error:", error);
    return next(error);
  }
};

export const updateInfluencer = async (req, res, next) => {
  try {
    const { data } = req.body;

    if (!data.mobileNo) return res.status(200).json({ success: false, message: 'Mobile No is Required' });
    if (!data.name) return res.status(200).json({ success: false, message: 'Name is required' });

    const existingInfluencer = await prisma.influencerCustomer.findFirst({
      where: { del: 0, id: { not: Number(data.update_id) }, OR: [ { mobileNo: data.mobileNo }, { supportContactNo: { contains: data.mobileNo } } ] },
    });

    if (existingInfluencer) {
      return res.status(200).json({ success: false, message: 'Mobile number already exists !' });
    }

    const updatedInfluencer = await prisma.influencerCustomer.update({
      where: { id: Number(data.update_id) },
      data: {
        name: data.name,
        mobileNo: data.mobileNo,
        supportContactNo: data.supportContactNo || '',
        testUserFlag: false,
        companyName: data.companyName || data.name,
        country: data.country || 'India',
        state: data.state || '',
        district: data.district || '',
        city: data.city || '',
        pincode: data.pincode || '',
        address: data.address || '',
        upiId: data.upiId || '',
        lastUpdatedOn: new Date(),
        lastUpdatedBy: req.user?.name || 'Admin'
      }
    });

    return res.status(200).json({
      success: true,
      message: 'Influencer updated successfully',
      data: updatedInfluencer
    });

  } catch (error) {
    console.error('Update Influencer error:', error);
    return next(error);
  }
};

export const updateSupportNumber = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { supportContactNo = '' } = req.body;

    if (!id || id <= 0) return res.status(200).json({ success: false, message: "Id is Required" });

    const updated = await prisma.influencerCustomer.updateMany({
      where: { id: Number(id) },
      data: { supportContactNo: supportContactNo || '' },
    });

    if (updated.count > 0) {
      return res.status(200).json({
        success: true,
        message: "Updated Successfully",
      });
    } else {
      return res.status(200).json({
        success: false,
        message: "Failed to Update",
      });
    }
  } catch (error) {
    console.error("updateSupportNumber error:", error);
    return next(error);
  }
};

export const influencerDetail = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(200).json({ success: false, message: 'Id is Required' });
    }

    const result = await prisma.influencerCustomer.findFirst({
      where: { id: Number(id), del: 0 },
      orderBy: { id: "desc" }
    });

    if (result) {
      return res.status(200).json({
        success: true,
        result
      });
    } else {
      return res.status(200).json({
        success: true,
        result: [],
        message: "No Data Found"
      });
    }

  } catch (error) {
    console.error("influencerCustomerDetail error:", error);
    return next(error);
  }
};

export const influencerLedger = async (req, res, next) => {
  try {
    const { id, filter = {}, pagelimit = 20, start = 0 } = req.body;

    if (!id) return res.status(200).json({ success: false, message: 'Id is Required' });

    const influencer = await prisma.influencerCustomer.findFirst({
      where: { id: Number(id) },
      select: { type: true },
    });

    if (!influencer) {
      return res.status(200).json({ success: false, message: 'Influencer not Found' });
    }

    const isRetailer = influencer.type === 3;
    const ledgerTable = isRetailer ? prisma.influencerLedger : prisma.ssStockLedger;

    let whereCondition = {};
    if (isRetailer) {
      whereCondition.influencerId = Number(id);
      if (filter.date_created) {
        whereCondition.dateCreated = {
          equals: new Date(filter.date_created),
        };
      }
      if (filter.date_from && filter.date_to) {
        whereCondition.dateCreated = {
          gte: new Date(filter.date_from),
          lte: new Date(filter.date_to),
        };
      }
    } else {
      whereCondition.influencer_id = Number(id);
      if (filter.date_created) {
        whereCondition.date_created = {
          equals: new Date(filter.date_created),
        };
      }
      if (filter.date_from && filter.date_to) {
        whereCondition.date_created = {
          gte: new Date(filter.date_from),
          lte: new Date(filter.date_to),
        };
      }
    }

    const totalCount = await ledgerTable.count({ where: whereCondition });

    const [rows, defaultHeaderData] = await Promise.all([
      ledgerTable.findMany({
        where: whereCondition,
        orderBy: { id: "desc" },
        skip: Number(start),
        take: pagelimit != 0 ? Number(pagelimit) : 20,
      }),

      prisma.$queryRaw`
        SELECT 
          header_name AS header,
          colFilterType AS filterType,
          prismaColName AS accessorKey,
          colDataType AS type
        FROM contract_header
        WHERE show_for_type LIKE CONCAT('%', ${influencer.type}, '%')
          AND module_id = 4
          AND headerType = 'Detail'
          AND del = 0
        ORDER BY default_sequence_number ASC
      `,
    ]); 

    return res.status(200).json({
      success: true,
      count: totalCount,
      result: rows,
      headerData: defaultHeaderData,
    });

  } catch (error) {
    console.error("influencerLedgerDetail error:", error);
    return next(error);
  }
};

export const ssDistAssign = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { distId } = req.body;

    if (!id) return res.status(200).json({ success: false, message: "id is required" });
    if (!distId || !Array.isArray(distId) || distId.length === 0)
      return res.status(200).json({ success: false, message: "distId is required" });

    // Fetch already assigned distributors
    const alreadyAssigned = await prisma.infToInfAssign.findMany({
      where: { infId: Number(id), del: 0 },
      select: { assignedInfId: true },
    });

    const assignedData = alreadyAssigned.map(a => a.assignedInfId);

    // Find existing assignments to remove
    const toRemove = assignedData.filter(d => !distId.includes(d));
    if (toRemove.length > 0) {
      await prisma.infToInfAssign.updateMany({
        where: {
          infId: Number(id),
          assignedInfId: { in: toRemove },
        },
        data: { del: 1 },
      });
    }

    // Find new assignments to add
    const toAdd = distId.filter(d => !assignedData.includes(d));
    if (toAdd.length > 0) {
      const createData = toAdd.map(d => ({
        dateCreated: new Date(),
        infId: Number(id),
        infType: 5,
        assignedInfId: Number(d),
        assignedInfType: 1,
        del: 0,
      }));
      await prisma.infToInfAssign.createMany({ data: createData });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Error in ssDistAssign:", error);
    return next(error);
  }
};

export const distList = async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const whereCondition = {
      type: 1,
      del: 0,
      ...(search && search.trim().length > 0 && {
        OR: [
          { name: { contains: search.trim() } },
          { companyName: { contains: search.trim() } },
          { mobileNo: { contains: search.trim() } }
        ]
      })
    };

    const users = await prisma.influencerCustomer.findMany({
      where: whereCondition,
      take: 15,
      orderBy: { companyName: 'asc' },
      select: {
        id: true,
        influencerType: true,
        companyName: true,
        name: true,
        mobileNo: true,
        uniqueId: true
      }
    });

    if (!users || users.length === 0) {
      return res.status(200).json({
        success: false,
        message: "Distributor not found",
        data: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: `Distributor List`,
      data: users,
    });
  } catch (error) {
    console.error("Error fetching distributor:", error);
    return next(error);
  }
};

