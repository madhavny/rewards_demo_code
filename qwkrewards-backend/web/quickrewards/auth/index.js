import { prisma } from "@shared/config/database.js";
import jwt from "jsonwebtoken";
import redisClient from "@shared/config/redis.js";
import { comparePassword, hashPassword, isPasswordHashed } from "@shared/utilities/password.js";
import logger from "@shared/utilities/logger.js";
import "dotenv/config";

export const generateToken = async (payload, expiresIn = process.env.JWT_EXPIRES_IN || "1h") => {
  // SECURITY FIX: Standardize JWT payload structure to match mobile app format
  // Wrap payload in 'data' property for consistency with auth middleware
  const token = jwt.sign({ data: payload }, process.env.JWT_SECRET, { expiresIn });
  await redisClient.set(`jwt:${token}`, "valid");
  return token;
};

export const verifyLogin = async (req, res, next) => {
  const { username, password } = req.body;

  try {
    if (!username || !password) {
      return res.status(401).json({
        success: false,
        message: "Username and password are required",
      });
    }

    const user = await prisma.sfaUser.findFirst({
      where: { username: username, del: false },
      select: {
        id: true,
        name: true,
        employeeId: true,
        username: true,
        password: true,
        accessLevel: true,
        designationId: true,
        designationName: true,
        userType: true,
        status: true
      }
    });

    if (!user) {
      logger.warn(`Failed login attempt for username: ${username}`);
      return res.status(401).json({
        success: false,
        message: "Invalid username or password",
      });
    }

    // Check if password is hashed or plain text (for backward compatibility)
    let passwordMatch = false;
    if (isPasswordHashed(user.password)) {
      // Use bcrypt for hashed passwords
      passwordMatch = await comparePassword(password, user.password);
    } else {
      // Plain text comparison (legacy - should be migrated)
      passwordMatch = password === user.password;

      // Auto-migrate to hashed password on successful login
      if (passwordMatch) {
        const hashedPassword = await hashPassword(password);
        try {
          await prisma.$executeRaw`UPDATE sfa_user SET password = ${hashedPassword} WHERE id = ${user.id}`;
          logger.info(`Password auto-migrated to bcrypt for user: ${user.username}`);
        } catch (err) {
          logger.error(`Failed to auto-migrate password: ${err.message}`);
        }
      }
    }

    if (!passwordMatch) {
      logger.warn(`Failed login attempt for username: ${username}`);
      return res.status(401).json({
        success: false,
        message: "Invalid username or password",
      });
    }

    if (user.status === 0) {
      logger.warn(`Inactive account login attempt: ${username}`);
      return res.status(403).json({
        success: false,
        message: "Account is inactive. Please contact admin",
      });
    }

    try {
      const now = new Date();
      await prisma.$executeRaw`UPDATE sfa_user SET latest_login = ${now} WHERE id = ${user.id}`;
    } catch (err) {
      logger.error(`Failed to update latest login: ${err.message}`);
    }

    const token = await generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        employeeId: user.employeeId,
        username: user.username,
        accessLevel: user.accessLevel,
        designationId: user.designationId,
        designationName: user.designationName,
        userType: user.userType
      }
    });

  } catch (error) {
    console.error("Login error:", error);
    next(error);
  }
};

export const updateLoginCreds = async (req, res, next) => {
  const { newUserName, newPassword } = req.body;
  const { id } = req.user;

  try {
    if (!newUserName || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "userId, newUserName and newPassword are required",
      });
    }

    // Validate password strength
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }

    const user = await prisma.sfaUser.findFirst({ where: { id: id } });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const existingUser = await prisma.sfaUser.findFirst({
      where: {
        username: newUserName,
        NOT: { id: id },
      },
    });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Username already taken",
      });
    }

    // Hash the new password
    const hashedPassword = await hashPassword(newPassword);

    const updatedUser = await prisma.sfaUser.update({
      where: { id: id },
      data: {
        username: newUserName,
        password: hashedPassword,
        lastUpdatedBy: 1,
        lastUpdatedByName: "Admin",
        lastUpdatedOn: new Date()
      },
    });

    logger.info(`Credentials updated for user: ${newUserName} (ID: ${id})`);

    return res.status(200).json({
      success: true,
      message: "Login credentials updated successfully",
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        employeeId: updatedUser.employeeId,
        username: updatedUser.username,
        accessLevel: updatedUser.accessLevel,
        designationId: updatedUser.designationId,
        designationName: updatedUser.designationName,
        userType: updatedUser.userType
      },
    });

  } catch (error) {
    console.error("Update credentials error:", error);
    next(error);
  }
};