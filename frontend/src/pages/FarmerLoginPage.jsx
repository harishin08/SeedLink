import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import InputField from '../components/InputField';
import PasswordField from '../components/PasswordField';
import Notification from '../components/Notification';
import LoadingSpinner from '../components/LoadingSpinner';
import { loginFarmer } from '../services/api';
import { useAuth } from '../context/AuthContext';

/**
 * Farmer Login page (/login/farmer).
 */
function FarmerLoginPage() {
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
        text: 'Please enter your email or mobile number and password.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginFarmer({ identifier: identifier.trim(), password });
      setUser(res.user);
      navigate('/farmer/dashboard', { replace: true });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Farmer Portal"
      title="Farmer Login"
      subtitle="Sign in with your registered email address or mobile number to access your dashboard."
      footerLinks={
        <div className="space-y-2">
          <p>
            New to SeedLink?{' '}
            <Link
              to="/register/farmer"
              className="font-semibold text-green-700 hover:underline"
            >
              Register as Farmer
            </Link>
          </p>
          <p className="text-xs text-slate-500">
            Are you a supplier?{' '}
            <Link
              to="/login/supplier"
              className="font-semibold text-green-700 hover:underline"
            >
              Supplier Login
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
          placeholder="farmer@example.com or 9876543210"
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
          {submitting ? <LoadingSpinner size="sm" label="Signing in..." /> : 'Login to Farmer Dashboard'}
        </button>
      </form>
    </AuthLayout>
  );
}

export default FarmerLoginPage;
