import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import InputField from '../components/InputField';
import PasswordField from '../components/PasswordField';
import Notification from '../components/Notification';
import LoadingSpinner from '../components/LoadingSpinner';
import { loginSupplier } from '../services/api';
import { useAuth } from '../context/AuthContext';

/**
 * Supplier Login page (/login/supplier).
 */
function SupplierLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState(
    location.state?.registeredMessage
      ? { type: 'success', text: location.state.registeredMessage }
      : null
  );
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!identifier.trim() || !password) {
      setStatusMessage({
        type: 'error',
        text: 'Please enter your business email or mobile number and password.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginSupplier({ identifier: identifier.trim(), password });
      setUser(res.user);
      navigate('/supplier/dashboard', { replace: true });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Supplier Portal"
      title="Supplier Login"
      subtitle="Access your SeedLink supplier dashboard and check your verification status."
      footerLinks={
        <div className="space-y-2">
          <p>
            Want to sell verified seeds or fertilizers?{' '}
            <Link
              to="/register/supplier"
              className="font-semibold text-green-700 hover:underline"
            >
              Register as Supplier
            </Link>
          </p>
          <p className="text-xs text-slate-500">
            Looking for agricultural inputs?{' '}
            <Link
              to="/login/farmer"
              className="font-semibold text-green-700 hover:underline"
            >
              Farmer Login
            </Link>
          </p>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {statusMessage && (
          <Notification
            type={statusMessage.type}
            message={statusMessage.text}
            onClose={() => setStatusMessage(null)}
          />
        )}

        <InputField
          label="Email or Mobile Number"
          name="identifier"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="business@example.com or 9876543210"
          required
          autoComplete="username"
        />

        <PasswordField
          label="Password"
          name="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          required
          autoComplete="current-password"
        />

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-semibold text-green-700 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-green-800 disabled:opacity-60 cursor-pointer"
        >
          {submitting ? <LoadingSpinner size="sm" label="Signing in..." /> : 'Login to Supplier Dashboard'}
        </button>
      </form>
    </AuthLayout>
  );
}

export default SupplierLoginPage;
