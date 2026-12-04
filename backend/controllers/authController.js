import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import User from '../models/User.js';
import {
  clearAuthCookie,
  generateToken,
  sanitizeUser,
  setAuthCookie,
} from '../utils/tokenUtils.js';
import {
  PASSWORD_POLICY_MESSAGE,
  findMissingFields,
  isStrongPassword,
  isValidEmail,
  isValidGstNumber,
  isValidMobileNumber,
  normalizeMobileNumber,
  sanitizeString,
} from '../utils/validationUtils.js';
import { sendPasswordResetEmail } from '../utils/emailUtils.js';

const removeUploadedFileIfPresent = async (file) => {
  if (!file?.path) return;
  try {
    await fs.unlink(file.path);
  } catch {
    // Ignore cleanup errors if file was already removed
  }
};

/**
 * @desc    Register a new farmer account
 * @route   POST /api/auth/farmer/register
 * @access  Public
 */
export const registerFarmer = async (req, res, next) => {
  try {
    const fullName = sanitizeString(req.body.fullName);
    const email = sanitizeString(req.body.email).toLowerCase();
    const mobileNumber = normalizeMobileNumber(req.body.mobileNumber);
    const password = req.body.password || '';
    const confirmPassword = req.body.confirmPassword || '';
    const state = sanitizeString(req.body.state);
    const district = sanitizeString(req.body.district);
    const village = sanitizeString(req.body.village);
    const address = sanitizeString(req.body.address);

    const missing = findMissingFields({
      'Full Name': fullName,
      'Email Address': email,
      'Mobile Number': mobileNumber,
      Password: password,
      'Confirm Password': confirmPassword,
      State: state,
      District: district,
      Village: village,
      'Complete Address': address,
    });

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Please provide all required fields: ${missing.join(', ')}.`,
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    if (!isValidMobileNumber(mobileNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit mobile number.',
      });
    }

    if (!isStrongPassword(password)) {
      return res.status(400).json({
        success: false,
        message: PASSWORD_POLICY_MESSAGE,
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Password and Confirm Password do not match.',
      });
    }

    const existingUser = await User.findOne({
      $or: [{ email }, { mobileNumber }],
    });

    if (existingUser) {
      const duplicateField =
        existingUser.email === email ? 'email address' : 'mobile number';
      return res.status(409).json({
        success: false,
        message: `An account with this ${duplicateField} is already registered.`,
      });
    }

    const farmer = await User.create({
      role: 'farmer',
      fullName,
      email,
      mobileNumber,
      password,
      state,
      district,
      village,
      address,
    });

    return res.status(201).json({
      success: true,
      message: 'Farmer registration successful. Please log in to continue.',
      user: sanitizeUser(farmer),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Authenticate farmer using email or mobile number and set HTTP-only JWT cookie
 * @route   POST /api/auth/farmer/login
 * @access  Public
 */
export const loginFarmer = async (req, res, next) => {
  try {
    const rawIdentifier = sanitizeString(
      req.body.identifier || req.body.email || req.body.mobileNumber
    );
    const password = req.body.password || '';

    if (!rawIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your email or mobile number and password.',
      });
    }

    const isEmailInput = rawIdentifier.includes('@');
    const query = isEmailInput
      ? { email: rawIdentifier.toLowerCase() }
      : { mobileNumber: normalizeMobileNumber(rawIdentifier) };

    const user = await User.findOne(query).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid login credentials.',
      });
    }

    if (user.role !== 'farmer') {
      return res.status(403).json({
        success: false,
        message: 'This login portal is restricted to farmer accounts.',
      });
    }

    const token = generateToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: 'Farmer login successful.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Register a new supplier account (initial approvalStatus = pending)
 * @route   POST /api/auth/supplier/register
 * @access  Public
 */
export const registerSupplier = async (req, res, next) => {
  try {
    const ownerName = sanitizeString(req.body.ownerName || req.body.fullName);
    const businessName = sanitizeString(req.body.businessName);
    const email = sanitizeString(req.body.email).toLowerCase();
    const mobileNumber = normalizeMobileNumber(req.body.mobileNumber);
    const password = req.body.password || '';
    const confirmPassword = req.body.confirmPassword || '';
    const businessAddress = sanitizeString(req.body.businessAddress || req.body.address);
    const state = sanitizeString(req.body.state);
    const district = sanitizeString(req.body.district);
    const gstNumber = sanitizeString(req.body.gstNumber).toUpperCase();
    const businessRegistrationDetails = sanitizeString(
      req.body.businessRegistrationDetails
    );

    const missing = findMissingFields({
      'Owner Name': ownerName,
      'Business Name': businessName,
      Email: email,
      'Mobile Number': mobileNumber,
      Password: password,
      'Confirm Password': confirmPassword,
      'Business Address': businessAddress,
      State: state,
      District: district,
      'Business Registration Details': businessRegistrationDetails,
    });

    if (missing.length > 0) {
      await removeUploadedFileIfPresent(req.file);
      return res.status(400).json({
        success: false,
        message: `Please provide all required fields: ${missing.join(', ')}.`,
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a valid business license or supporting document.',
      });
    }

    if (!isValidEmail(email)) {
      await removeUploadedFileIfPresent(req.file);
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    if (!isValidMobileNumber(mobileNumber)) {
      await removeUploadedFileIfPresent(req.file);
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit mobile number.',
      });
    }

    if (!isValidGstNumber(gstNumber)) {
      await removeUploadedFileIfPresent(req.file);
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 15-character GST number or leave it blank if not applicable.',
      });
    }

    if (!isStrongPassword(password)) {
      await removeUploadedFileIfPresent(req.file);
      return res.status(400).json({
        success: false,
        message: PASSWORD_POLICY_MESSAGE,
      });
    }

    if (password !== confirmPassword) {
      await removeUploadedFileIfPresent(req.file);
      return res.status(400).json({
        success: false,
        message: 'Password and Confirm Password do not match.',
      });
    }

    const existingUser = await User.findOne({
      $or: [{ email }, { mobileNumber }],
    });

    if (existingUser) {
      await removeUploadedFileIfPresent(req.file);
      const duplicateField =
        existingUser.email === email ? 'email address' : 'mobile number';
      return res.status(409).json({
        success: false,
        message: `An account with this ${duplicateField} is already registered.`,
      });
    }

    const supplier = await User.create({
      role: 'supplier',
      fullName: ownerName,
      email,
      mobileNumber,
      password,
      state,
      district,
      address: businessAddress,
      supplierDetails: {
        businessName,
        gstNumber,
        businessRegistrationDetails,
        licenseDocument: {
          originalName: req.file.originalname,
          filename: req.file.filename,
          mimeType: req.file.mimetype,
          size: req.file.size,
          path: `uploads/licenses/${req.file.filename}`,
        },
        approvalStatus: 'pending',
      },
    });

    return res.status(201).json({
      success: true,
      message:
        'Supplier registration submitted successfully. Your account is pending admin verification.',
      user: sanitizeUser(supplier),
    });
  } catch (error) {
    await removeUploadedFileIfPresent(req.file);
    return next(error);
  }
};

/**
 * @desc    Authenticate supplier and set HTTP-only JWT cookie
 * @route   POST /api/auth/supplier/login
 * @access  Public
 */
export const loginSupplier = async (req, res, next) => {
  try {
    const rawIdentifier = sanitizeString(
      req.body.identifier || req.body.email || req.body.mobileNumber
    );
    const password = req.body.password || '';

    if (!rawIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your email or mobile number and password.',
      });
    }

    const isEmailInput = rawIdentifier.includes('@');
    const query = isEmailInput
      ? { email: rawIdentifier.toLowerCase() }
      : { mobileNumber: normalizeMobileNumber(rawIdentifier) };

    const user = await User.findOne(query).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid login credentials.',
      });
    }

    if (user.role !== 'supplier') {
      return res.status(403).json({
        success: false,
        message: 'This login portal is restricted to supplier accounts.',
      });
    }

    const token = generateToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: 'Supplier login successful.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Authenticate admin user and set HTTP-only JWT cookie
 * @route   POST /api/auth/admin/login
 * @access  Public
 */
export const loginAdmin = async (req, res, next) => {
  try {
    const email = sanitizeString(req.body.email).toLowerCase();
    const password = req.body.password || '';

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please enter admin email and password.',
      });
    }

    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrator credentials.',
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Administrator privileges are required.',
      });
    }

    const token = generateToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: 'Admin login successful.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Clear authentication cookie and log out user
 * @route   POST /api/auth/logout
 * @access  Public
 */
export const logout = (_req, res) => {
  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};

/**
 * @desc    Get currently authenticated user's profile
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
};

/**
 * @desc    Generate expiring password reset token without revealing account existence
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
export const forgotPassword = async (req, res, next) => {
  try {
    const email = sanitizeString(req.body.email).toLowerCase();

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    const genericResponse = {
      success: true,
      message:
        'If an account with that email exists, password reset instructions have been sent.',
    };

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(200).json(genericResponse);
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    await user.save({ validateBeforeSave: false });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;

    await sendPasswordResetEmail({
      to: user.email,
      fullName: user.fullName,
      resetUrl,
    });

    return res.status(200).json(genericResponse);
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Reset user password using a valid unexpired reset token
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
export const resetPassword = async (req, res, next) => {
  try {
    const rawToken = sanitizeString(req.body.token);
    const password = req.body.password || '';
    const confirmPassword = req.body.confirmPassword || '';

    if (!rawToken || !password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Reset token, new password, and confirmation password are required.',
      });
    }

    if (!isStrongPassword(password)) {
      return res.status(400).json({
        success: false,
        message: PASSWORD_POLICY_MESSAGE,
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Password and Confirm Password do not match.',
      });
    }

    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Password reset token is invalid or has expired.',
      });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. You can now log in.',
    });
  } catch (error) {
    return next(error);
  }
};
