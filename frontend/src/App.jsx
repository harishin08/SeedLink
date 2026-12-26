import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import FarmerRegisterPage from './pages/FarmerRegisterPage';
import FarmerLoginPage from './pages/FarmerLoginPage';
import SupplierRegisterPage from './pages/SupplierRegisterPage';
import SupplierLoginPage from './pages/SupplierLoginPage';
import AdminLoginPage from './pages/AdminLoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import FarmerDashboardPage from './pages/FarmerDashboardPage';
import FarmerProductsPage from './pages/FarmerProductsPage';
import FarmerProductDetailPage from './pages/FarmerProductDetailPage';
import FarmerComparePage from './pages/FarmerComparePage';
import FarmerProfilePage from './pages/FarmerProfilePage';
import FarmerCartPage from './pages/FarmerCartPage';
import FarmerCheckoutPage from './pages/FarmerCheckoutPage';
import FarmerOrdersPage from './pages/FarmerOrdersPage';
import FarmerOrderDetailPage from './pages/FarmerOrderDetailPage';
import FarmerPaymentPage from './pages/FarmerPaymentPage';
import FarmerPaymentsPage from './pages/FarmerPaymentsPage';
import FarmerPaymentSuccessPage from './pages/FarmerPaymentSuccessPage';
import FarmerPaymentFailedPage from './pages/FarmerPaymentFailedPage';
import FarmerDeliveryTrackingPage from './pages/FarmerDeliveryTrackingPage';
import FarmerInvoicesPage from './pages/FarmerInvoicesPage';
import FarmerHelpPage from './pages/FarmerHelpPage';
import FarmerAIPage from './pages/FarmerAIPage';
import SupplierDashboardPage from './pages/SupplierDashboardPage';
import SupplierProductsPage from './pages/SupplierProductsPage';
import SupplierAddProductPage from './pages/SupplierAddProductPage';
import SupplierEditProductPage from './pages/SupplierEditProductPage';
import SupplierProductDetailPage from './pages/SupplierProductDetailPage';
import SupplierProfilePage from './pages/SupplierProfilePage';
import SupplierOrdersPage from './pages/SupplierOrdersPage';
import SupplierOrderDetailPage from './pages/SupplierOrderDetailPage';
import SupplierDeliveryPage from './pages/SupplierDeliveryPage';
import SupplierShipmentUpdatePage from './pages/SupplierShipmentUpdatePage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminProductsPage from './pages/AdminProductsPage';
import AdminOrdersPage from './pages/AdminOrdersPage';
import AdminPaymentsPage from './pages/AdminPaymentsPage';
import AdminDeliveriesPage from './pages/AdminDeliveriesPage';

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
          {/* Public Landing & Authentication Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/register/farmer" element={<FarmerRegisterPage />} />
          <Route path="/login/farmer" element={<FarmerLoginPage />} />
          <Route path="/register/supplier" element={<SupplierRegisterPage />} />
          <Route path="/login/supplier" element={<SupplierLoginPage />} />
          <Route path="/login/admin" element={<AdminLoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Farmer Marketplace Protected Routes */}
          <Route
            path="/farmer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/products"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerProductsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/products/seeds"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerProductsPage lockedCategory="Seeds" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/products/fertilizers"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerProductsPage lockedCategory="Fertilizers" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/products/:id"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerProductDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/compare"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerComparePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/profile"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/cart"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerCartPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/checkout"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerCheckoutPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/orders"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerOrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/orders/:id"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerOrderDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/payments"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerPaymentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/payment/:checkoutGroupId"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerPaymentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/payment/success"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerPaymentSuccessPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/payment/failed"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerPaymentFailedPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/deliveries"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerDeliveryTrackingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/orders/:orderId/delivery"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerDeliveryTrackingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/invoices"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerInvoicesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/help"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerHelpPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/ai"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerAIPage />
              </ProtectedRoute>
            }
          />

          {/* Supplier Marketplace Management Protected Routes */}
          <Route
            path="/supplier/dashboard"
            element={
              <ProtectedRoute allowedRoles={['supplier']}>
                <SupplierDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supplier/products"
            element={
              <ProtectedRoute allowedRoles={['supplier']}>
                <SupplierProductsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supplier/products/add"
            element={
              <ProtectedRoute allowedRoles={['supplier']}>
                <SupplierAddProductPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supplier/products/:id"
            element={
              <ProtectedRoute allowedRoles={['supplier']}>
                <SupplierProductDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supplier/products/:id/edit"
            element={
              <ProtectedRoute allowedRoles={['supplier']}>
                <SupplierEditProductPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supplier/profile"
            element={
              <ProtectedRoute allowedRoles={['supplier']}>
                <SupplierProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supplier/orders"
            element={
              <ProtectedRoute allowedRoles={['supplier']}>
                <SupplierOrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supplier/orders/:id"
            element={
              <ProtectedRoute allowedRoles={['supplier']}>
                <SupplierOrderDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supplier/deliveries"
            element={
              <ProtectedRoute allowedRoles={['supplier']}>
                <SupplierDeliveryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supplier/deliveries/:id"
            element={
              <ProtectedRoute allowedRoles={['supplier']}>
                <SupplierShipmentUpdatePage />
              </ProtectedRoute>
            }
          />

          {/* Admin Protected Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/products"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminProductsPage defaultStatusTab="all" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/products/pending"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminProductsPage defaultStatusTab="pending" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/orders"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminOrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/payments"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminPaymentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/deliveries"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDeliveriesPage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
