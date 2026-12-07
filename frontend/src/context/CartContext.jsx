import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  addToCart as addToCartApi,
  clearCart as clearCartApi,
  getCart as getCartApi,
  removeFromCart as removeFromCartApi,
  updateCartItem as updateCartItemApi,
} from '../services/api';
import { useAuth } from './AuthContext';

const EMPTY_CART = {
  items: [],
  summary: {
    itemCount: 0,
    totalUnits: 0,
    subtotal: 0,
    total: 0,
    hasUnavailableItems: false,
    hasStockIssues: false,
    canCheckout: false,
  },
};

const CartContext = createContext(null);

/**
 * Provides persistent MongoDB shopping cart state for authenticated farmers.
 */
export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [mutatingProductId, setMutatingProductId] = useState(null);

  const refreshCart = useCallback(async () => {
    if (!user || user.role !== 'farmer') {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }

    setLoading(true);
    try {
      const res = await getCartApi();
      const nextCart = res?.cart || EMPTY_CART;
      setCart(nextCart);
      return nextCart;
    } catch {
      return EMPTY_CART;
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = useCallback(async (productId, quantity = 1) => {
    setMutatingProductId(productId);
    try {
      const res = await addToCartApi(productId, quantity);
      if (res?.cart) setCart(res.cart);
      return res;
    } finally {
      setMutatingProductId(null);
    }
  }, []);

  const updateQuantity = useCallback(async (productId, quantity) => {
    setMutatingProductId(productId);
    try {
      const res = await updateCartItemApi(productId, quantity);
      if (res?.cart) setCart(res.cart);
      return res;
    } finally {
      setMutatingProductId(null);
    }
  }, []);

  const removeItem = useCallback(async (productId) => {
    setMutatingProductId(productId);
    try {
      const res = await removeFromCartApi(productId);
      if (res?.cart) setCart(res.cart);
      return res;
    } finally {
      setMutatingProductId(null);
    }
  }, []);

  const clearCart = useCallback(async () => {
    setLoading(true);
    try {
      const res = await clearCartApi();
      setCart(res?.cart || EMPTY_CART);
      return res;
    } finally {
      setLoading(false);
    }
  }, []);

  const resetLocalCart = useCallback(() => {
    setCart(EMPTY_CART);
  }, []);

  const getProductCartQuantity = useCallback(
    (productId) => {
      const match = (cart?.items || []).find(
        (item) => (item.productId || item.product?._id) === productId
      );
      return match ? Number(match.quantity) || 0 : 0;
    },
    [cart]
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        items: cart?.items || [],
        summary: cart?.summary || EMPTY_CART.summary,
        itemCount: cart?.summary?.totalUnits || 0,
        loading,
        mutatingProductId,
        refreshCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        resetLocalCart,
        getProductCartQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside a CartProvider');
  }
  return ctx;
}
