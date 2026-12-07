import express from 'express';
import {
  addItemToCart,
  clearMyCart,
  getMyCart,
  removeItemFromCart,
  updateCartItemQuantity,
} from '../controllers/cartController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

// All shopping cart routes require an authenticated farmer
router.use(protect, authorizeRoles('farmer'));

router.get('/', getMyCart);
router.post('/items', addItemToCart);
router.patch('/items/:productId', updateCartItemQuantity);
router.delete('/items/:productId', removeItemFromCart);
router.delete('/', clearMyCart);

export default router;
