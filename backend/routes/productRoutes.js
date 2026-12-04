import express from 'express';
import {
  compareProducts,
  getFeaturedProducts,
  getProductById,
  getProductCategories,
  getProducts,
  searchProducts,
} from '../controllers/productController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Protect all farmer marketplace browsing routes; allow farmers and admins
router.use(protect, authorizeRoles('farmer', 'admin'));

// Static routes must precede /:id
router.get('/featured', getFeaturedProducts);
router.get('/categories', getProductCategories);
router.get('/search', searchProducts);
router.get('/compare', compareProducts);

// Collection and item routes
router.get('/', getProducts);
router.get('/:id', getProductById);

export default router;
