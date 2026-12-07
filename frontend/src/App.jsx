import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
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
import SupplierDashboardPage from './pages/SupplierDashboardPage';
import SupplierProductsPage from './pages/SupplierProductsPage';
import SupplierAddProductPage from './pages/SupplierAddProductPage';
import SupplierEditProductPage from './pages/SupplierEditProductPage';
import SupplierProductDetailPage from './pages/SupplierProductDetailPage';
import SupplierProfilePage from './pages/SupplierProfilePage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminProductsPage from './pages/AdminProductsPage';

function App() {
  return (
    <AuthProvider>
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

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
