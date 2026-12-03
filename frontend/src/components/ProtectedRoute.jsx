import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

const ROLE_LOGIN_MAP = {
  farmer: '/login/farmer',
  supplier: '/login/supplier',
  admin: '/login/admin',
};

const ROLE_DASHBOARD_MAP = {
  farmer: '/farmer/dashboard',
  supplier: '/supplier/dashboard',
  admin: '/admin/dashboard',
};

/**
 * Protects role-restricted routes by verifying active session and role authorization.
 */
function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-green-50/40">
        <LoadingSpinner label="Verifying your session..." size="lg" />
      </div>
    );
  }

  if (!user) {
    const targetLogin =
      (allowedRoles?.length === 1 && ROLE_LOGIN_MAP[allowedRoles[0]]) ||
      '/login/farmer';
    return <Navigate to={targetLogin} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_DASHBOARD_MAP[user.role] || '/'} replace />;
  }

  return children;
}

export default ProtectedRoute;
