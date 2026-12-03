import User from '../models/User.js';
import { AUTH_COOKIE_NAME, sanitizeUser, verifyToken } from '../utils/tokenUtils.js';

/**
 * Verifies JWT from the HTTP-only cookie (or Bearer token header fallback)
 * and attaches the authenticated user to req.user.
 */
export const protect = async (req, res, next) => {
  try {
    let token = req.cookies?.[AUTH_COOKIE_NAME];

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in to continue.',
      });
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Account associated with this session no longer exists.',
      });
    }

    req.user = sanitizeUser(user);
    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session. Please log in again.',
    });
  }
};

/**
 * Restricts product-management actions to suppliers approved by an administrator.
 */
export const requireApprovedSupplier = (req, res, next) => {
  if (!req.user || req.user.role !== 'supplier') {
    return res.status(403).json({
      success: false,
      message: 'Supplier access required.',
    });
  }

  const approvalStatus = req.user.supplierDetails?.approvalStatus || 'pending';
  if (approvalStatus !== 'approved') {
    return res.status(403).json({
      success: false,
      message: `Supplier account is currently ${approvalStatus}. Admin approval is required before managing products.`,
    });
  }

  return next();
};
