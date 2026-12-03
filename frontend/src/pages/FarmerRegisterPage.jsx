import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import InputField from '../components/InputField';
import PasswordField from '../components/PasswordField';
import Notification from '../components/Notification';
import LoadingSpinner from '../components/LoadingSpinner';
import { registerFarmer } from '../services/api';
import {
  PASSWORD_HINT,
  validateEmail,
  validateMobile,
  validateStrongPassword,
} from '../utils/formValidation';

const INITIAL_FORM = {
  fullName: '',
  email: '',
  mobileNumber: '',
  password: '',
  confirmPassword: '',
  state: '',
  district: '',
  village: '',
  address: '',
};

/**
 * Farmer Registration page (/register/farmer).
 */
function FarmerRegisterPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.fullName.trim()) errors.fullName = 'Full name is required.';
    if (!validateEmail(formData.email)) {
      errors.email = 'Enter a valid email address.';
    }
    if (!validateMobile(formData.mobileNumber)) {
      errors.mobileNumber = 'Enter a valid 10-digit mobile number.';
    }
    if (!validateStrongPassword(formData.password)) {
      errors.password = PASSWORD_HINT;
    }
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    if (!formData.state.trim()) errors.state = 'State is required.';
    if (!formData.district.trim()) errors.district = 'District is required.';
    if (!formData.village.trim()) errors.village = 'Village is required.';
    if (!formData.address.trim()) errors.address = 'Complete address is required.';

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const res = await registerFarmer(formData);
      setStatusMessage({
        type: 'success',
        text: res.message || 'Registration successful! Redirecting to login...',
      });
      setFormData(INITIAL_FORM);
      setTimeout(() => {
        navigate('/login/farmer', {
          state: { registeredMessage: 'Account created! Please log in.' },
        });
      }, 1500);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Farmer Registration"
      title="Create Farmer Account"
      subtitle="Join SeedLink to discover certified seeds and verified fertilizers from trusted suppliers."
      maxWidthClass="max-w-2xl"
      footerLinks={
        <p>
          Already registered as a farmer?{' '}
          <Link
            to="/login/farmer"
            className="font-semibold text-green-700 hover:underline"
          >
            Login here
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

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Full Name"
            name="fullName"
            value={formData.fullName}
            onChange={handleChange}
            placeholder="e.g., Ramesh Kumar"
            error={fieldErrors.fullName}
            required
          />
          <InputField
            label="Email Address"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="farmer@example.com"
            error={fieldErrors.email}
            required
            autoComplete="email"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Mobile Number"
            name="mobileNumber"
            type="tel"
            value={formData.mobileNumber}
            onChange={handleChange}
            placeholder="10-digit mobile number"
            error={fieldErrors.mobileNumber}
            required
            autoComplete="tel"
          />
          <InputField
            label="State"
            name="state"
            value={formData.state}
            onChange={handleChange}
            placeholder="e.g., Telangana"
            error={fieldErrors.state}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="District"
            name="district"
            value={formData.district}
            onChange={handleChange}
            placeholder="e.g., Warangal"
            error={fieldErrors.district}
            required
          />
          <InputField
            label="Village"
            name="village"
            value={formData.village}
            onChange={handleChange}
            placeholder="e.g., Hasanparthy"
            error={fieldErrors.village}
            required
          />
        </div>

        <InputField
          label="Complete Address"
          name="address"
          value={formData.address}
          onChange={handleChange}
          placeholder="House no., street, landmark, PIN code"
          error={fieldErrors.address}
          required
          multiline
          rows={2}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordField
            label="Password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Create strong password"
            error={fieldErrors.password}
            helperText={PASSWORD_HINT}
            required
            autoComplete="new-password"
          />
          <PasswordField
            label="Confirm Password"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="Re-enter password"
            error={fieldErrors.confirmPassword}
            required
            autoComplete="new-password"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 flex w-full items-center justify-center rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-green-800 disabled:opacity-60 cursor-pointer"
        >
          {submitting ? <LoadingSpinner size="sm" label="Creating account..." /> : 'Register as Farmer'}
        </button>
      </form>
    </AuthLayout>
  );
}

export default FarmerRegisterPage;
