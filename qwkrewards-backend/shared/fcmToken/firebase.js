import admin from "firebase-admin";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

// Use environment variables instead of file (more secure)
// Fallback to file for backward compatibility during migration
let credential;

if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL) {
  // Use environment variables (RECOMMENDED)
  credential = admin.credential.cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL
  });
} else {
  // Fallback to file (DEPRECATED - will be removed in future)
  const serviceAccountPath = path.resolve("shared/fcmToken/firebase-service-account.json");

  if (fs.existsSync(serviceAccountPath)) {
    const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, "utf8"));
    credential = admin.credential.cert(serviceAccount);
    console.warn('⚠️  WARNING: Using firebase-service-account.json file. Please migrate to environment variables.');
  } else {
    throw new Error('Firebase credentials not found. Please set FIREBASE_* environment variables.');
  }
}

admin.initializeApp({ credential });

export default admin;
