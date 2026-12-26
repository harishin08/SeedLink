const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

/**
 * Reusable fetch wrapper for SeedLink API requests.
 * Includes credentials so HTTP-only authentication cookies are sent and stored.
 */
export async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const isFormData = options.body instanceof FormData;

  const headers = isFormData
    ? { ...options.headers }
    : { 'Content-Type': 'application/json', ...options.headers };

  const response = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const error = new Error(
      data?.message || `Request failed with status ${response.status}`
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function checkBackendHealth() {
  return apiRequest('/health', { method: 'GET' });
}

export async function registerFarmer(payload) {
  return apiRequest('/auth/farmer/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginFarmer(payload) {
  return apiRequest('/auth/farmer/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function registerSupplier(formData) {
  return apiRequest('/auth/supplier/register', {
    method: 'POST',
    body: formData,
  });
}

export async function loginSupplier(payload) {
  return apiRequest('/auth/supplier/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginAdmin(payload) {
  return apiRequest('/auth/admin/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function logoutUser() {
  return apiRequest('/auth/logout', { method: 'POST' });
}

export async function getCurrentUser() {
  return apiRequest('/auth/me', { method: 'GET' });
}

export async function forgotPassword(email) {
  return apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(payload) {
  return apiRequest('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getAdminDashboardStats() {
  return apiRequest('/auth/admin/stats', { method: 'GET' });
}

export async function updateSupplierApprovalStatus(supplierId, payload) {
  return apiRequest(`/auth/admin/suppliers/${supplierId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export async function getProducts(params = {}) {
  return apiRequest(`/products${buildQueryString(params)}`, { method: 'GET' });
}

export async function getFeaturedProducts() {
  return apiRequest('/products/featured', { method: 'GET' });
}

export async function getProductCategories() {
  return apiRequest('/products/categories', { method: 'GET' });
}

export async function searchProducts(params = {}) {
  return apiRequest(`/products/search${buildQueryString(params)}`, {
    method: 'GET',
  });
}

export async function getProductSuggestions(q) {
  return apiRequest(
    `/products/search${buildQueryString({ q, suggestionsOnly: true })}`,
    { method: 'GET' }
  );
}

export async function compareProducts(params = {}) {
  return apiRequest(`/products/compare${buildQueryString(params)}`, {
    method: 'GET',
  });
}

export async function getProductById(productId) {
  return apiRequest(`/products/${productId}`, { method: 'GET' });
}

// Phase 4: Supplier Product Management APIs
export async function getSupplierDashboard() {
  return apiRequest('/supplier/dashboard', { method: 'GET' });
}

export async function getSupplierProducts(params = {}) {
  return apiRequest(`/supplier/products${buildQueryString(params)}`, {
    method: 'GET',
  });
}

export async function getSupplierProductById(productId) {
  return apiRequest(`/supplier/products/${productId}`, { method: 'GET' });
}

export async function createSupplierProduct(formData) {
  return apiRequest('/supplier/products', {
    method: 'POST',
    body: formData,
  });
}

export async function updateSupplierProduct(productId, formData) {
  return apiRequest(`/supplier/products/${productId}`, {
    method: 'PUT',
    body: formData,
  });
}

export async function updateSupplierProductStock(productId, stockQuantity) {
  return apiRequest(`/supplier/products/${productId}/stock`, {
    method: 'PATCH',
    body: JSON.stringify({ stockQuantity }),
  });
}

export async function deleteSupplierProduct(productId) {
  return apiRequest(`/supplier/products/${productId}`, { method: 'DELETE' });
}

export async function getSupplierProfile() {
  return apiRequest('/supplier/profile', { method: 'GET' });
}

export async function updateSupplierProfile(payload) {
  return apiRequest('/supplier/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

// Phase 4: Admin Product Moderation APIs
export async function getAdminPendingProducts(params = {}) {
  return apiRequest(`/admin/products/pending${buildQueryString(params)}`, {
    method: 'GET',
  });
}

export async function getAdminProducts(params = {}) {
  return apiRequest(`/admin/products${buildQueryString(params)}`, {
    method: 'GET',
  });
}

export async function getAdminProductById(productId) {
  return apiRequest(`/admin/products/${productId}`, { method: 'GET' });
}

export async function approveAdminProduct(productId, payload = {}) {
  return apiRequest(`/admin/products/${productId}/approve`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function rejectAdminProduct(productId, payload) {
  return apiRequest(`/admin/products/${productId}/reject`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// Phase 5: Farmer Shopping Cart APIs
export async function getCart() {
  return apiRequest('/cart', { method: 'GET' });
}

export async function addToCart(productId, quantity = 1) {
  return apiRequest('/cart/items', {
    method: 'POST',
    body: JSON.stringify({ productId, quantity }),
  });
}

export async function updateCartItem(productId, quantity) {
  return apiRequest(`/cart/items/${productId}`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  });
}

export async function removeFromCart(productId) {
  return apiRequest(`/cart/items/${productId}`, { method: 'DELETE' });
}

export async function clearCart() {
  return apiRequest('/cart', { method: 'DELETE' });
}

// Phase 5: Farmer Checkout & Order History APIs
export async function checkoutOrders(payload) {
  return apiRequest('/orders/checkout', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getFarmerOrders(params = {}) {
  return apiRequest(`/orders${buildQueryString(params)}`, { method: 'GET' });
}

export async function getFarmerOrderById(orderId) {
  return apiRequest(`/orders/${orderId}`, { method: 'GET' });
}

export async function cancelFarmerOrder(orderId, reason = '') {
  return apiRequest(`/orders/${orderId}/cancel`, {
    method: 'PATCH',
    body: JSON.stringify({ reason }),
  });
}

// Phase 5: Supplier Order Management APIs
export async function getSupplierOrders(params = {}) {
  return apiRequest(`/supplier/orders${buildQueryString(params)}`, {
    method: 'GET',
  });
}

export async function getSupplierOrderById(orderId) {
  return apiRequest(`/supplier/orders/${orderId}`, { method: 'GET' });
}

export async function updateSupplierOrderStatus(orderId, payload) {
  return apiRequest(`/supplier/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// Phase 5: Admin Order Monitoring APIs (Read-Only)
export async function getAdminOrders(params = {}) {
  return apiRequest(`/admin/orders${buildQueryString(params)}`, {
    method: 'GET',
  });
}

export async function getAdminOrderById(orderId) {
  return apiRequest(`/admin/orders/${orderId}`, { method: 'GET' });
}

// Phase 6: Payment Management APIs
export async function createRazorpayOrder(checkoutGroupId) {
  return apiRequest('/payments/create-order', {
    method: 'POST',
    body: JSON.stringify({ checkoutGroupId }),
  });
}

export async function verifyRazorpayPayment(payload) {
  return apiRequest('/payments/verify', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function recordRazorpayFailure(payload) {
  return apiRequest('/payments/failure', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function selectCodForCheckout(checkoutGroupId) {
  return apiRequest('/payments/cod/select', {
    method: 'POST',
    body: JSON.stringify({ checkoutGroupId }),
  });
}

export async function collectCodPayment(payload) {
  return apiRequest('/payments/cod/collect', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function initiatePaymentRefund(paymentId, payload) {
  return apiRequest(`/payments/${paymentId}/refund`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getPaymentHistory(params = {}) {
  return apiRequest(`/payments/history${buildQueryString(params)}`, {
    method: 'GET',
  });
}

export async function getPaymentByCheckoutGroup(checkoutGroupId) {
  return apiRequest(`/payments/${encodeURIComponent(checkoutGroupId)}`, {
    method: 'GET',
  });
}

// Phase 6: Delivery Management APIs
export async function getDeliveries(params = {}) {
  return apiRequest(`/deliveries${buildQueryString(params)}`, { method: 'GET' });
}

export async function getDeliveryById(deliveryId) {
  return apiRequest(`/deliveries/${deliveryId}`, { method: 'GET' });
}

export async function getDeliveryByOrderId(orderId) {
  return apiRequest(`/deliveries/order/${orderId}`, { method: 'GET' });
}

export async function assignDelivery(payload) {
  return apiRequest('/deliveries/assign', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateDeliveryStatus(deliveryId, payload) {
  return apiRequest(`/deliveries/${deliveryId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function updateSupplierShipment(deliveryId, payload) {
  return apiRequest(`/deliveries/${deliveryId}/shipment`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function confirmDelivery(deliveryId, payload = {}) {
  return apiRequest(`/deliveries/${deliveryId}/confirm`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// Phase 6: Invoice Management APIs
export async function getInvoices(params = {}) {
  return apiRequest(`/invoices${buildQueryString(params)}`, { method: 'GET' });
}

export async function getInvoiceByOrderId(orderId) {
  return apiRequest(`/invoices/${orderId}`, { method: 'GET' });
}

export function getInvoiceDownloadUrl(orderId) {
  return `${API_BASE_URL}/invoices/${orderId}/download`;
}

// SeedLink AI Assistant APIs
export async function sendAIChatMessage(payload) {
  return apiRequest('/ai/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getAIChatHistory(conversationId = '') {
  const query = conversationId
    ? `?conversationId=${encodeURIComponent(conversationId)}`
    : '';
  return apiRequest(`/ai/history${query}`, { method: 'GET' });
}

export async function clearAIChatHistory(conversationId = '') {
  const query = conversationId
    ? `?conversationId=${encodeURIComponent(conversationId)}`
    : '';
  return apiRequest(`/ai/history${query}`, { method: 'DELETE' });
}
