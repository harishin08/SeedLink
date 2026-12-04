import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SupplierLayout from '../components/SupplierLayout';
import ProductForm from '../components/ProductForm';
import Notification from '../components/Notification';
import { useAuth } from '../context/AuthContext';
import { createSupplierProduct } from '../services/api';

/**
 * Add New Product page (/supplier/products/add) restricted to approved suppliers.
 */
function SupplierAddProductPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isApproved = user?.supplierDetails?.approvalStatus === 'approved';

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    setServerError('');
    try {
      const res = await createSupplierProduct(formData);
      navigate(`/supplier/products/${res.product._id}`, {
        replace: true,
        state: { notice: res.message },
      });
    } catch (err) {
      setServerError(err.message || 'Failed to submit product.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SupplierLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Add New Product
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              All newly submitted products enter as <strong>Pending</strong>{' '}
              until reviewed and approved by a SeedLink administrator.
            </p>
          </div>
          <Link
            to="/supplier/products"
            className="text-sm font-semibold text-green-700 hover:underline"
          >
            &larr; Back to My Products
          </Link>
        </div>

        {!isApproved ? (
          <Notification
            type="warning"
            message={`Your supplier account is currently "${
              user?.supplierDetails?.approvalStatus || 'pending'
            }". You cannot submit products until an administrator approves your business account.`}
          />
        ) : (
          <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
            <ProductForm
              onSubmit={handleSubmit}
              submitting={submitting}
              submitLabel="Submit Product for Approval"
              serverError={serverError}
            />
          </section>
        )}
      </div>
    </SupplierLayout>
  );
}

export default SupplierAddProductPage;
