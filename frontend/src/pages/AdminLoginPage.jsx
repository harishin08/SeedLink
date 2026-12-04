import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import InputField from '../components/InputField';
import PasswordField from '../components/PasswordField';
import Notification from '../components/Notification';
import LoadingSpinner from '../components/LoadingSpinner';
import { loginAdmin } from '../services/api';
import { useAuth } from '../context/AuthContext';

/**
 * Restricted Admin Login page (/login/admin). Public registration is intentionally disabled.
 */
function AdminLoginPage() {
  const navigate = useNavigate();
  const { setUser } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!email.trim() || !password) {
      setStatusMessage({
        type: 'error',
        text: 'Please enter administrator email and password.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginAdmin({ email: email.trim(), password });
      setUser(res.user);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Restricted Admin Access"
      title="Administrator Login"
      subtitle="Authorized SeedLink platform administrators only. Admin accounts are provisioned securely on the server."
      footerLinks={
        <p className="text-xs text-slate-500">
          Not an administrator?{' '}
          <Link
            to="/login/farmer"
            className="font-semibold text-green-700 hover:underline"
          >
            Farmer Login
          </Link>{' '}
          &bull;{' '}
          <Link
            to="/login/supplier"
            className="font-semibold text-green-700 hover:underline"
          >
            Supplier Login
          </Link>
        </p>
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
          label="Admin Email"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@seedlink.example.com"
          required
          autoComplete="email"
        />

        <PasswordField
          label="Password"
          name="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter admin password"
          required
          autoComplete="current-password"
        />

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
        >
          {submitting ? <LoadingSpinner size="sm" label="Verifying credentials..." /> : 'Sign In as Administrator'}
        </button>
      </form>
    </AuthLayout>
  );
}

export default AdminLoginPage;
