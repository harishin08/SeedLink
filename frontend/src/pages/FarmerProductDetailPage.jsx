import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import ProductDetails from '../components/ProductDetails';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import { getProductById } from '../services/api';

/**
 * Detailed Product View page (/farmer/products/:id).
 */
function FarmerProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadProduct = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getProductById(id);
        if (active) setProduct(res.product || null);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load product details.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProduct();
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <FarmerLayout>
      {loading ? (
        <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-green-100 bg-white">
          <LoadingSpinner label="Loading product details..." size="lg" />
        </div>
      ) : error || !product ? (
        <div className="space-y-4">
          <Notification
            type="error"
            message={error || 'Product could not be found.'}
          />
          <Link
            to="/farmer/products"
            className="inline-block rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
          >
            &larr; Return to Product Catalog
          </Link>
        </div>
      ) : (
        <ProductDetails product={product} />
      )}
    </FarmerLayout>
  );
}

export default FarmerProductDetailPage;
