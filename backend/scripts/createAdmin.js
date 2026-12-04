import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import {
  PASSWORD_POLICY_MESSAGE,
  isStrongPassword,
  isValidEmail,
  sanitizeString,
} from '../utils/validationUtils.js';

dotenv.config({ path: new URL('../.env', import.meta.url) });

/**
 * Securely creates the initial SeedLink administrator account using environment variables.
 * Usage: npm run create-admin
 */
const createAdmin = async () => {
  const adminName = sanitizeString(process.env.ADMIN_NAME) || 'SeedLink Administrator';
  const adminEmail = sanitizeString(process.env.ADMIN_EMAIL).toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';

  if (
    !adminEmail ||
    !adminPassword ||
    adminPassword === 'replace_with_strong_admin_password'
  ) {
    console.error(
      'Admin setup error: ADMIN_EMAIL and ADMIN_PASSWORD must be configured in backend/.env.'
    );
    process.exit(1);
  }

  if (!isValidEmail(adminEmail)) {
    console.error('Admin setup error: ADMIN_EMAIL must be a valid email address.');
    process.exit(1);
  }

  if (!isStrongPassword(adminPassword)) {
    console.error(`Admin setup error: ${PASSWORD_POLICY_MESSAGE}`);
    process.exit(1);
  }

  await connectDB();

  try {
    const existing = await User.findOne({ email: adminEmail });
    if (existing) {
      if (existing.role === 'admin') {
        console.log(`Admin account already exists for ${adminEmail}.`);
      } else {
        console.error(
          `Cannot create admin: an account with ${adminEmail} already exists with role '${existing.role}'.`
        );
        process.exitCode = 1;
      }
      return;
    }

    await User.create({
      role: 'admin',
      fullName: adminName,
      email: adminEmail,
      password: adminPassword,
    });

    console.log(`Administrator account created successfully for ${adminEmail}.`);
  } finally {
    await mongoose.connection.close();
  }
};

createAdmin().catch((err) => {
  console.error(`Admin creation failed: ${err.message}`);
  process.exit(1);
});
