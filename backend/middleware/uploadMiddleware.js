import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LICENSE_UPLOAD_DIR = path.resolve(__dirname, '..', 'uploads', 'licenses');
export const PRODUCT_UPLOAD_DIR = path.resolve(
  __dirname,
  '..',
  'uploads',
  'products'
);

fs.mkdirSync(LICENSE_UPLOAD_DIR, { recursive: true });
fs.mkdirSync(PRODUCT_UPLOAD_DIR, { recursive: true });

const ALLOWED_LICENSE_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const buildSafeFilename = (originalname) => {
  const ext = path.extname(path.basename(originalname)).toLowerCase();
  const safeBase = path
    .basename(originalname, ext)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 35);
  const rand = crypto.randomBytes(4).toString('hex');
  return `${Date.now()}-${rand}-${safeBase || 'file'}${ext}`;
};

const licenseStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(LICENSE_UPLOAD_DIR, { recursive: true });
    cb(null, LICENSE_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    cb(null, buildSafeFilename(file.originalname));
  },
});

const ALLOWED_LICENSE_EXTENSIONS = new Set([
  '.pdf',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
]);

const licenseFilter = (_req, file, cb) => {
  const ext = path.extname(path.basename(file.originalname)).toLowerCase();
  if (
    !ALLOWED_LICENSE_MIME_TYPES.has(file.mimetype) ||
    !ALLOWED_LICENSE_EXTENSIONS.has(ext)
  ) {
    const err = new Error(
      'Only PDF, JPG, PNG, or WEBP license documents are allowed.'
    );
    err.statusCode = 400;
    return cb(err);
  }
  return cb(null, true);
};

const licenseUpload = multer({
  storage: licenseStorage,
  fileFilter: licenseFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
  },
});

/**
 * Middleware wrapper for supplier license document upload with clean 400 error handling.
 */
export const uploadSupplierLicense = (req, res, next) => {
  const singleUpload = licenseUpload.single('licenseDocument');
  singleUpload(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Invalid license document upload.',
      });
    }
    return next();
  });
};

const productImageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(PRODUCT_UPLOAD_DIR, { recursive: true });
    cb(null, PRODUCT_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    cb(null, buildSafeFilename(file.originalname));
  },
});

const productImageFilter = (_req, file, cb) => {
  const ext = path.extname(path.basename(file.originalname)).toLowerCase();
  if (
    !ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype) ||
    !ALLOWED_IMAGE_EXTENSIONS.has(ext)
  ) {
    const err = new Error(
      'Only valid image files (.jpg, .jpeg, .png, .webp) are allowed.'
    );
    err.statusCode = 400;
    return cb(err);
  }
  return cb(null, true);
};

const productImageUpload = multer({
  storage: productImageStorage,
  fileFilter: productImageFilter,
  limits: {
    fileSize: 3 * 1024 * 1024, // 3 MB per image
    files: 5,
  },
});

/**
 * Middleware wrapper for up to 5 product image uploads with strict extension & MIME validation.
 */
export const uploadProductImages = (req, res, next) => {
  const multiUpload = productImageUpload.array('images', 5);
  multiUpload(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Invalid product image upload.',
      });
    }
    return next();
  });
};

/**
 * Safely deletes uploaded product image files given public /uploads/products/<name> paths.
 * Blocks path traversal outside PRODUCT_UPLOAD_DIR.
 */
export const deleteProductImageFiles = async (imagePaths = []) => {
  if (!Array.isArray(imagePaths) || imagePaths.length === 0) return;

  for (const imgPath of imagePaths) {
    if (typeof imgPath !== 'string' || !imgPath.startsWith('/uploads/products/')) {
      continue;
    }
    const filename = path.basename(imgPath);
    const resolved = path.resolve(PRODUCT_UPLOAD_DIR, filename);
    if (!resolved.startsWith(PRODUCT_UPLOAD_DIR + path.sep)) {
      continue;
    }
    try {
      await fs.promises.unlink(resolved);
    } catch {
      // Ignore missing files
    }
  }
};
