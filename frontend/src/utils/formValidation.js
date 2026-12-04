export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MOBILE_REGEX = /^[6-9]\d{9}$|^\d{10,15}$/;
export const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;
export const GST_REGEX =
  /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const PASSWORD_HINT =
  'Minimum 8 characters with uppercase, lowercase, number, and special character.';

export function validateEmail(email) {
  return EMAIL_REGEX.test((email || '').trim());
}

export function validateMobile(mobile) {
  const cleaned = (mobile || '').trim().replace(/[\s()-]/g, '').replace(/^\+91/, '');
  return MOBILE_REGEX.test(cleaned);
}

export function validateStrongPassword(password) {
  return STRONG_PASSWORD_REGEX.test(password || '');
}

export function validateGst(gst) {
  const value = (gst || '').trim().toUpperCase();
  return value === '' || GST_REGEX.test(value);
}
