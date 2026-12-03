import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import InputField from '../components/InputField';
import PasswordField from '../components/PasswordField';
import Notification from '../components/Notification';
import LoadingSpinner from '../components/LoadingSpinner';
import { resetPassword } from '../services/api';
import { PASSWORD_HINT, validateStrongPassword } from '../utils/formValidation';

/**
 * Reset Password page (/reset-password) validating expiring reset token and updating password.
 */
function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!token.trim()) {
      setStatusMessage({ type: 'error', text: 'Reset token is required.' });
      return;
    }
    if (!validateStrongPassword(password)) {
      setStatusMessage({ type: 'error', text: PASSWORD_HINT });
      return;
    }
    if (password !== confirmPassword) {
      setStatusMessage({
        type: 'error',
        text: 'Password and Confirm Password do not match.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetPassword({
        token: token.trim(),
        password,
        confirmPassword,
      });
      setStatusMessage({ type: 'success', text: res.message });
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Account Recovery"
      title="Reset Your Password"
      subtitle="Enter your reset token and choose a new strong password for your SeedLink account."
      footerLinks={
        <p className="text-xs">
          Ready to sign in?{' '}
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
          label="Reset Token"
          name="token"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Paste the reset token from your email link"
          required
        />

        <PasswordField
          label="New Password"
          name="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Create strong password"
          helperText={PASSWORD_HINT}
          required
          autoComplete="new-password"
        />

        <PasswordField
          label="Confirm New Password"
          name="confirmPassword"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter new password"
          required
          autoComplete="new-password"
        />

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-green-800 disabled:opacity-60 cursor-pointer"
        >
          {submitting ? <LoadingSpinner size="sm" label="Updating password..." /> : 'Update Password'}
        </button>
      </form>
    </AuthLayout>
  );
}

export default ResetPasswordPage;
