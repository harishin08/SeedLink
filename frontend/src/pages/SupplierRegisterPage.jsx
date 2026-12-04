import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import InputField from '../components/InputField';
import PasswordField from '../components/PasswordField';
import Notification from '../components/Notification';
import LoadingSpinner from '../components/LoadingSpinner';
import { registerSupplier } from '../services/api';
import {
  PASSWORD_HINT,
  validateEmail,
  validateGst,
  validateMobile,
  validateStrongPassword,
} from '../utils/formValidation';

const INITIAL_FORM = {
  ownerName: '',
  businessName: '',
  email: '',
  mobileNumber: '',
  password: '',
  confirmPassword: '',
  businessAddress: '',
  state: '',
  district: '',
  gstNumber: '',
  businessRegistrationDetails: '',
};

/**
 * Supplier Registration page (/register/supplier) including license document upload.
 */
function SupplierRegisterPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [licenseFile, setLicenseFile] = useState(null);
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

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setLicenseFile(file);
    if (fieldErrors.licenseDocument) {
      setFieldErrors((prev) => ({ ...prev, licenseDocument: '' }));
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.ownerName.trim()) errors.ownerName = 'Owner name is required.';
    if (!formData.businessName.trim()) {
      errors.businessName = 'Business name is required.';
    }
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
    if (!formData.businessAddress.trim()) {
      errors.businessAddress = 'Business address is required.';
    }
    if (!formData.state.trim()) errors.state = 'State is required.';
    if (!formData.district.trim()) errors.district = 'District is required.';
    if (!validateGst(formData.gstNumber)) {
      errors.gstNumber = 'Enter a valid 15-character GSTIN or leave blank if exempt.';
    }
    if (!formData.businessRegistrationDetails.trim()) {
      errors.businessRegistrationDetails =
        'Business registration or seed license details are required.';
    }
    if (!licenseFile) {
      errors.licenseDocument =
        'Upload your seed/fertilizer license or supporting business document.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const payload = new FormData();
      Object.entries(formData).forEach(([key, val]) => {
        payload.append(key, val);
      });
      payload.append('licenseDocument', licenseFile);

      const res = await registerSupplier(payload);
      setStatusMessage({
        type: 'success',
        text:
          res.message ||
          'Supplier registration submitted! Your account is pending admin verification.',
      });
      setFormData(INITIAL_FORM);
      setLicenseFile(null);

      setTimeout(() => {
        navigate('/login/supplier', {
          state: {
            registeredMessage:
              'Registration submitted! Log in to view your admin verification status.',
          },
        });
      }, 1800);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Supplier Onboarding"
      title="Register as Verified Supplier"
      subtitle="Submit your business and license details. New supplier accounts remain pending until reviewed by an admin."
      maxWidthClass="max-w-2xl"
      footerLinks={
        <p>
          Already registered as a supplier?{' '}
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

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Owner Name"
            name="ownerName"
            value={formData.ownerName}
            onChange={handleChange}
            placeholder="e.g., Suresh Reddy"
            error={fieldErrors.ownerName}
            required
          />
          <InputField
            label="Business Name"
            name="businessName"
            value={formData.businessName}
            onChange={handleChange}
            placeholder="e.g., GreenHarvest Agro Inputs"
            error={fieldErrors.businessName}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Email Address"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="business@example.com"
            error={fieldErrors.email}
            required
            autoComplete="email"
          />
          <InputField
            label="Mobile Number"
            name="mobileNumber"
            type="tel"
            value={formData.mobileNumber}
            onChange={handleChange}
            placeholder="10-digit mobile number"
            error={fieldErrors.mobileNumber}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="State"
            name="state"
            value={formData.state}
            onChange={handleChange}
            placeholder="e.g., Telangana"
            error={fieldErrors.state}
            required
          />
          <InputField
            label="District"
            name="district"
            value={formData.district}
            onChange={handleChange}
            placeholder="e.g., Hyderabad"
            error={fieldErrors.district}
            required
          />
        </div>

        <InputField
          label="Business Address"
          name="businessAddress"
          value={formData.businessAddress}
          onChange={handleChange}
          placeholder="Shop/warehouse number, street, market yard, PIN"
          error={fieldErrors.businessAddress}
          required
          multiline
          rows={2}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="GST Number (Optional if exempt)"
            name="gstNumber"
            value={formData.gstNumber}
            onChange={handleChange}
            placeholder="e.g., 36ABCDE1234F1Z5"
            error={fieldErrors.gstNumber}
          />
          <InputField
            label="Business Registration Details"
            name="businessRegistrationDetails"
            value={formData.businessRegistrationDetails}
            onChange={handleChange}
            placeholder="License No. / Udyam / Trade Reg. ID"
            error={fieldErrors.businessRegistrationDetails}
            required
          />
        </div>

        <div>
          <label
            htmlFor="licenseDocument"
            className="block text-sm font-semibold text-slate-700"
          >
            License or Supporting Document Upload
            <span className="ml-0.5 text-red-600">*</span>
          </label>
          <input
            id="licenseDocument"
            name="licenseDocument"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            onChange={handleFileChange}
            className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-green-50 file:px-3.5 file:py-1.5 file:text-xs file:font-semibold file:text-green-800 hover:file:bg-green-100"
          />
          <p className="mt-1 text-xs text-slate-500">
            Accepted formats: PDF, JPG, PNG, WEBP (max 5 MB).
          </p>
          {fieldErrors.licenseDocument && (
            <p className="mt-1 text-xs font-medium text-red-600">
              {fieldErrors.licenseDocument}
            </p>
          )}
        </div>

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
          {submitting ? (
            <LoadingSpinner size="sm" label="Submitting application..." />
          ) : (
            'Submit Supplier Registration'
          )}
        </button>
      </form>
    </AuthLayout>
  );
}

export default SupplierRegisterPage;
