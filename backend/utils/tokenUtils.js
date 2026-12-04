import jwt from 'jsonwebtoken';

export const AUTH_COOKIE_NAME = 'seedlink_token';

/**
 * Reads JWT secret strictly from environment variables.
 */
const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret === 'replace_with_a_long_random_secret_string') {
    throw new Error('JWT_SECRET is not configured in environment variables.');
  }
  return secret;
};

/**
 * Generates a signed JWT containing user ID and role.
 */
export const generateToken = (user) => {
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn }
  );
};

/**
 * Verifies a signed JWT and returns its decoded payload.
 */
export const verifyToken = (token) => {
  return jwt.verify(token, getJwtSecret());
};

/**
 * Returns standard cookie options for HTTP-only JWT storage.
 */
export const getAuthCookieOptions = () => {
  const isSecure =
    process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  };
};

/**
 * Attaches the authentication JWT as a secure HTTP-only cookie.
 */
export const setAuthCookie = (res, token) => {
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
};

/**
 * Clears the authentication cookie on logout.
 */
export const clearAuthCookie = (res) => {
  const { maxAge, ...clearOptions } = getAuthCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, clearOptions);
};

/**
 * Returns a clean user object without sensitive fields.
 */
export const sanitizeUser = (userDoc) => {
  const userObj = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
  delete userObj.password;
  delete userObj.resetPasswordToken;
  delete userObj.resetPasswordExpires;
  delete userObj.__v;
  return userObj;
};
