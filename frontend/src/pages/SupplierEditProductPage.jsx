import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import SupplierLayout from '../components/SupplierLayout';
import EditProductForm from '../components/EditProductForm';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import { useAuth } from '../context/AuthContext';
import {
  getSupplierProductById,
  updateSupplierProduct,
} from '../services/api';

/**
 * Edit Product page (/supplier/products/:id/edit).
 */
function SupplierEditProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isApproved = user?.supplierDetails?.approvalStatus === 'approved';

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    let active = true;
    const loadProduct = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getSupplierProductById(id);
        if (active) setProduct(res.product);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load product.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProduct();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    setServerError('');
    try {
      const res = await updateSupplierProduct(id, formData);
      navigate(`/supplier/products/${id}`, {
        replace: true,
        state: { notice: res.message },
      });
    } catch (err) {
      setServerError(err.message || 'Failed to update product.');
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
              Edit Product
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Updating product details, pricing, images, or specifications on an
              approved product will automatically reset it to{' '}
              <strong>Pending Re-Approval</strong>.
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
            }". You cannot edit products until an administrator approves your business account.`}
          />
        ) : loading ? (
          <div className="flex justify-center rounded-2xl border border-green-100 bg-white p-10">
            <LoadingSpinner label="Loading product details..." />
          </div>
        ) : error || !product ? (
          <Notification
            type="error"
            message={error || 'Product could not be loaded.'}
          />
        ) : (
          <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
            <EditProductForm
              product={product}
              onSubmit={handleSubmit}
              submitting={submitting}
              serverError={serverError}
            />
          </section>
        )}
      </div>
    </SupplierLayout>
  );
}

export default SupplierEditProductPage;
