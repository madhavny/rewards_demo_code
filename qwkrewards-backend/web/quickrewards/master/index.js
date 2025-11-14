import { prisma } from '@shared/config/database.js';
import { format } from "date-fns";
import dotenv from 'dotenv';
dotenv.config();

export const categoryList = async (req, res, next) => {
  try {
    const search = req.body.search || {};
    const pagelimit = req.body.pagelimit ? Number(req.body.pagelimit) : undefined;
    const start = req.body.start ? Number(req.body.start) : undefined;

    const whereFilter = { del: false };

    if (search.date_created) whereFilter.dateCreated = new Date(search.date_created);
    if (search.segment) whereFilter.category = { contains: search.segment };
    if (search.created_by) whereFilter.createdByName = { contains: search.created_by };
    if (search.status) whereFilter.status = search.status === 'active' ? 1 : 0;
    
    const [segment_count, segment_list, defaultHeaderData] = await Promise.all([
      prisma.masterCategory.count({ where: whereFilter }),
      prisma.masterCategory.findMany({
        where: whereFilter,
        skip: start,
        take: pagelimit,
        orderBy: { id: 'desc' },
      }),
      prisma.$queryRaw`
        SELECT 
          header_name AS header,
          colFilterType AS filterType,
          prismaColName AS accessorKey,
          colDataType AS type
        FROM contract_header
        WHERE module_id = 1
          AND headerType = 'List'
          AND del = 0
        ORDER BY default_sequence_number ASC
      `,
    ]);

    return res.status(200).json({
      success: true,
      result: segment_list,
      count: segment_count,
      headerData: defaultHeaderData,
      message: segment_list.length ? '' : 'No Data Found',
    });

  } catch (error) {
    console.error("Error fetching category list:", error);
    return next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.body;

    if (!id || id <= 0) {
      return res.status(200).json({
        success: false,
        message: "Id is Required",
      });
    }

    const updated = await prisma.masterCategory.updateMany({
      where: { id: Number(id) },
      data: { del: true },
    });

    if (updated.count > 0) {
      return res.status(200).json({
        success: true,
        message: "Category deleted successfully",
      });
    } else {
      return res.status(200).json({
        success: false,
        message: "Delete failed or category not found",
      });
    }
  } catch (error) {
    console.error("deleteCategory error:", error);
    return next(error);
  }
};

export const productList = async (req, res, next) => {
  try {
    const { filter, start, pagelimit } = req.body;

    // Build where filter
    const whereFilter = { del: false };

    if (filter?.dateCreated) {
      const dateStr = format(new Date(filter.dateCreated), "yyyy-MM-dd");
      whereFilter.dateCreated = {
        gte: new Date(`${dateStr}T00:00:00.000Z`),
        lte: new Date(`${dateStr}T23:59:59.999Z`),
      };
    }

    if (filter?.status) {
      if (filter.status === "active") {
        whereFilter.status = 1;
      } else if (filter.status === "deactive") {
        whereFilter.status = 0;
      }
    }

    if (filter?.segment) whereFilter.categoryId = Number(filter.segment);
    if (filter?.productCode) whereFilter.productCode = { contains: filter.productCode };
    if (filter?.productName) whereFilter.productName = { contains: filter.productName };

    const [productList, productCount, defaultHeaderData] = await Promise.all([
      prisma.masterProduct.findMany({
        where: whereFilter,
        orderBy: { id: "desc" },
        skip: start ? Number(start) : 0,
        take: pagelimit ? Number(pagelimit) : 10,
      }),
      prisma.masterProduct.count({ where: whereFilter }),
      prisma.$queryRaw`
        SELECT 
          header_name AS header,
          colFilterType AS filterType,
          prismaColName AS accessorKey,
          colDataType AS type
        FROM contract_header
        WHERE module_id = 2
          AND headerType = 'List'
          AND del = 0
        ORDER BY default_sequence_number ASC
      `,
    ]);

    // Fetch categories for products
    const categoryIds = [...new Set(productList.map((p) => p.categoryId))];
    const categories = await prisma.masterCategory.findMany({
      where: { id: { in: categoryIds }, del: false },
      select: { id: true, category: true },
    });

    // Map category name to products
    const categoryMap = new Map(categories.map((c) => [c.id, c.category]));
    const productListWithCategory = productList.map((p) => ({
      ...p,
      category: categoryMap.get(p.categoryId) || null,
    }));

    return res.status(200).json({
      success: true,
      result: productListWithCategory,
      count: productCount,
      headerData: defaultHeaderData,
      statusMsg: "Success",
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    return next(error);
  }
};

export const addEditCategory = async (req, res, next) => {
  try {
    const { type, id, category } = req.body;

    if (!type || (type !== "edit" && type !== "add")) {
      return res.status(200).json({ success: false, message: "Invalid type" });
    }
    if (!category || category.trim() === "") {
      return res.status(200).json({ success: false, message: "Category is Required" });
    }

    if (type === "edit") {
      if (!id || id <= 0) {
        return res.status(200).json({ success: false, message: "Invalid ID" });
      }

      const duplicate = await prisma.masterCategory.findFirst({
        where: { category, id: { not: Number(id) }, del: false },
      });

      if (duplicate) {
        return res.status(200).json({ success: false, message: "Category Already Exists" });
      }

      // Update
      const updated = await prisma.masterCategory.update({
        where: { id: Number(id) },
        data: { category },
      });

      if (updated) {
        return res.status(200).json({ success: true, message: "Category Updated Successfully" });
      } else {
        return res.status(500).json({ success: false, message: "Failed to update" });
      }

    } else if (type === "add") {
      const duplicate = await prisma.masterCategory.findFirst({
        where: { category, del: false },
      });

      if (duplicate) {
        return res.status(200).json({ success: false, message: "Category Already Exists" });
      }

      // Insert
      const newCategory = await prisma.masterCategory.create({
        data: {
          dateCreated: new Date(),
          createdBy: 1,
          createdByName: "Admin",
          category,
          status: 1,
          del: false,
        },
      });

      if (newCategory?.id) {
        return res.status(200).json({ success: true, message: "Category Added Successfully", category_id: newCategory.id });
      } else {
        return res.status(500).json({ success: false, message: "Failed to add category" });
      }
    }
  } catch (error) {
    console.error("Error in addCategory:", error);
    return next(error);
  }
};

export const addProduct = async (req, res, next) => {
  try {
    const data = req.body.data;

    if (!data?.product_name) return res.status(400).json({ success: false, message: "Product Name is Required" });
    if (!data?.product_code) return res.status(400).json({ success: false, message: "Product Code is Required" });
    if (!data?.segment_id) return res.status(400).json({ success: false, message: "Category is Required" });

    const existingProduct = await prisma.masterProduct.count({
      where: { productCode: data.product_code, del: false },
    });

    if (existingProduct > 0) {
      return res.status(200).json({ success: false, message: "Product Already Exist." });
    }

    const product = await prisma.masterProduct.create({
      data: {
        dateCreated: new Date(),
        createdBy: 1,
        createdByName: 'Admin',
        productName: data.product_name,
        productCode: data.product_code,
        smallPackingSize: data.small_packing_size ?? 0,
        categoryId: Number(data.segment_id),
        status: 1,
        del: false,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Product added successfully",
      result: { id: product.id },
    });
  } catch (error) {
    console.error("addProduct error:", error);
    return next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.body;

    if (!id || id <= 0) {
      return res.status(200).json({
        success: false,
        message: "Id is Required",
      });
    }

    const updated = await prisma.masterProduct.updateMany({
      where: { id: Number(id) },
      data: { del: true },
    });

    if (updated.count > 0) {
      return res.status(200).json({
        success: true,
        message: "Product deleted successfully",
      });
    } else {
      return res.status(200).json({
        success: false,
        message: "Delete failed or product not found",
      });
    }
  } catch (error) {
    console.error("deleteProduct error:", error);
    return next(error);
  }
};