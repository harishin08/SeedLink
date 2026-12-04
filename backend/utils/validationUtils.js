const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MOBILE_REGEX = /^[6-9]\d{9}$|^\d{10,15}$/;
const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

/**
 * Safely trims string input.
 */
export const sanitizeString = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * Normalizes mobile numbers by stripping spaces, dashes, and leading +91/0 where appropriate.
 */
export const normalizeMobileNumber = (value) => {
  const cleaned = sanitizeString(value).replace(/[\s()-]/g, '');
  if (cleaned.startsWith('+91') && cleaned.length === 13) {
    return cleaned.slice(3);
  }
  return cleaned;
};

export const isValidEmail = (email) => EMAIL_REGEX.test(sanitizeString(email).toLowerCase());

export const isValidMobileNumber = (mobile) =>
  MOBILE_REGEX.test(normalizeMobileNumber(mobile));

export const isStrongPassword = (password) =>
  typeof password === 'string' && STRONG_PASSWORD_REGEX.test(password);

export const isValidGstNumber = (gst) => {
  const normalized = sanitizeString(gst).toUpperCase();
  return normalized === '' || GST_REGEX.test(normalized);
};

/**
 * Validates required string fields and returns a list of missing field labels.
 */
export const findMissingFields = (fieldsMap) => {
  return Object.entries(fieldsMap)
    .filter(([, value]) => !sanitizeString(value))
    .map(([label]) => label);
};

export const PASSWORD_POLICY_MESSAGE =
  'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.';
